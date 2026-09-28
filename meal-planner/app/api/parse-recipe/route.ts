import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const MAX_TEXT_CHARS = 50_000;
const MAX_PAGE_CHARS = 24_000;
const FETCH_TIMEOUT_MS = 12_000;

const parsedRecipeSchema = z.object({
  title: z.string().trim().min(1),
  ingredients: z.array(z.string()),
  instructions: z.array(z.string()),
  prepTime: z.union([z.string(), z.number()]),
  servings: z.union([z.string(), z.number()]),
});

const RECIPE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "ingredients", "instructions", "prepTime", "servings"],
  properties: {
    title: { type: "string", description: "Recipe name" },
    ingredients: {
      type: "array",
      items: { type: "string" },
      description: "Each ingredient as its own string, including quantity",
    },
    instructions: {
      type: "array",
      items: { type: "string" },
      description: "Ordered cooking steps, one string per step",
    },
    prepTime: {
      anyOf: [{ type: "string" }, { type: "number" }],
      description: 'Prep time, such as "25 minutes" or a number of minutes',
    },
    servings: {
      anyOf: [{ type: "string" }, { type: "number" }],
      description: "How many people the recipe serves",
    },
  },
} as const;

const SYSTEM_INSTRUCTION = `You extract a single recipe from the source the user provides.
Return only JSON that matches the schema.
Use an empty string when prep time or servings are unknown.
Use empty arrays when ingredients or steps are missing.
Do not invent ingredients or steps that are not supported by the source.`;

class ParseRecipeError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ParseRecipeError";
  }
}

export async function POST(request: Request) {
  try {
    const input = readInput(await readJson(request));
    const source = await buildSource(input);
    const recipe = await parseWithGemini(source);
    return NextResponse.json(recipe);
  } catch (error) {
    if (error instanceof ParseRecipeError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    console.error("parse-recipe failed", error);
    return NextResponse.json(
      { error: "Failed to parse the recipe." },
      { status: 500 },
    );
  }
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ParseRecipeError("Request body must be JSON.", 400);
  }
}

function readInput(body: unknown): { text?: string; url?: string } {
  if (!body || typeof body !== "object") {
    throw new ParseRecipeError("Request body must be a JSON object.", 400);
  }

  const record = body as Record<string, unknown>;
  const text = typeof record.text === "string" ? record.text.trim() : "";
  const url = typeof record.url === "string" ? record.url.trim() : "";

  if (!text && !url) {
    throw new ParseRecipeError("Provide recipe text or a recipe URL.", 400);
  }

  if (text.length > MAX_TEXT_CHARS) {
    throw new ParseRecipeError("Recipe text is too long.", 400);
  }

  return {
    text: text || undefined,
    url: url || undefined,
  };
}

async function buildSource(input: { text?: string; url?: string }) {
  const parts: string[] = [];

  if (input.url) {
    const pageText = await fetchRecipePage(input.url);
    parts.push(`Source URL: ${input.url}\n\nPage content:\n${pageText}`);
  }

  if (input.text) {
    parts.push(`Recipe text:\n${input.text}`);
  }

  return parts.join("\n\n");
}

async function parseWithGemini(source: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new ParseRecipeError("GEMINI_API_KEY is not configured.", 500);
  }

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: source,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.1,
      responseMimeType: "application/json",
      responseJsonSchema: RECIPE_JSON_SCHEMA,
    },
  });

  const raw = response.text;
  if (!raw) {
    throw new ParseRecipeError("The model returned an empty response.", 502);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonFence(raw));
  } catch {
    throw new ParseRecipeError("The model did not return valid JSON.", 502);
  }

  const result = parsedRecipeSchema.safeParse(parsed);
  if (!result.success) {
    throw new ParseRecipeError("The model returned an unexpected recipe shape.", 502);
  }

  if (result.data.ingredients.length === 0 && result.data.instructions.length === 0) {
    throw new ParseRecipeError("No recipe could be extracted from that input.", 422);
  }

  return result.data;
}

function stripJsonFence(raw: string) {
  return raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
}

async function fetchRecipePage(rawUrl: string) {
  let current = assertPublicRecipeUrl(rawUrl);

  for (let hop = 0; hop < 4; hop += 1) {
    const response = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9",
        "User-Agent": "MealPlanner/1.0",
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        throw new ParseRecipeError("Recipe URL redirected without a location.", 422);
      }
      current = assertPublicRecipeUrl(new URL(location, current).toString());
      continue;
    }

    if (!response.ok) {
      throw new ParseRecipeError(
        `Could not fetch the recipe URL (${response.status}).`,
        422,
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (
      contentType &&
      !contentType.includes("text/") &&
      !contentType.includes("application/xhtml") &&
      !contentType.includes("application/xml") &&
      !contentType.includes("application/json")
    ) {
      throw new ParseRecipeError("Recipe URL did not return readable text.", 422);
    }

    const text = htmlToText(await response.text()).slice(0, MAX_PAGE_CHARS);
    if (!text) {
      throw new ParseRecipeError("The recipe URL did not contain readable text.", 422);
    }

    return text;
  }

  throw new ParseRecipeError("Recipe URL redirected too many times.", 422);
}

function assertPublicRecipeUrl(rawUrl: string) {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new ParseRecipeError("Recipe URL is not valid.", 400);
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ParseRecipeError("Recipe URL must use http or https.", 400);
  }

  if (url.username || url.password) {
    throw new ParseRecipeError("Recipe URL must not include credentials.", 400);
  }

  if (isPrivateHostname(url.hostname)) {
    throw new ParseRecipeError("Recipe URL must be a public address.", 400);
  }

  return url;
}

function isPrivateHostname(hostname: string) {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "::"
  ) {
    return true;
  }

  if (host.startsWith("127.") || host.startsWith("10.") || host.startsWith("192.168.")) {
    return true;
  }

  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) {
    return true;
  }

  if (host.startsWith("169.254.")) {
    return true;
  }

  if (host.includes(":")) {
    return (
      host.startsWith("fe80:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("::ffff:127.") ||
      host.startsWith("::ffff:10.") ||
      host.startsWith("::ffff:192.168.")
    );
  }

  return false;
}

function htmlToText(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}
