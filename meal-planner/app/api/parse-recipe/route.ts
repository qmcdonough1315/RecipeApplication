import { createPartFromBase64, createUserContent, GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const MAX_TEXT_CHARS = 50_000;
const MAX_PAGE_CHARS = 24_000;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 12_000;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
]);

const parsedRecipeSchema = z.object({
  title: z.string().trim().min(1),
  ingredients: z.array(z.string()),
  instructions: z.array(z.string()),
  prepTime: z.union([z.string(), z.number()]),
  servings: z.union([z.string(), z.number()]),
  source: z.string(),
});

const RECIPE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "ingredients", "instructions", "prepTime", "servings", "source"],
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
    source: {
      type: "string",
      description:
        'Publication or site name, such as "New York Times Cooking" or "Salt Fat Acid Heat". Empty string if unknown.',
    },
  },
} as const;

const SYSTEM_INSTRUCTION = `You extract a single recipe from the source the user provides.
Return only JSON that matches the schema.
Use an empty string when prep time, servings, or source are unknown.
Use empty arrays when ingredients or steps are missing.
Set source to the website, publication, or cookbook name. When a URL is included, use the site name rather than the raw URL.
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
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const recipe = await parseWithGemini(await imageContentFromForm(await request.formData()));
      return NextResponse.json(attachSource(recipe));
    }

    const input = readInput(await readJson(request));
    if (input.image) {
      const recipe = await parseWithGemini(imageContent(input.image));
      return NextResponse.json(attachSource(recipe));
    }

    const pageText = await buildSource(input);
    const recipe = await parseWithGemini(pageText);
    return NextResponse.json(attachSource(recipe, input.url));
  } catch (error) {
    if (error instanceof ParseRecipeError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    console.error("parse-recipe failed", error);
    const busy = error instanceof Error && /high demand|UNAVAILABLE/i.test(error.message);
    return NextResponse.json(
      {
        error: busy
          ? "The recipe model is busy right now. Try again in a moment."
          : "Failed to parse the recipe.",
      },
      { status: busy ? 503 : 500 },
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

function readInput(body: unknown): {
  text?: string;
  url?: string;
  image?: { data: string; mimeType: string };
} {
  if (!body || typeof body !== "object") {
    throw new ParseRecipeError("Request body must be a JSON object.", 400);
  }

  const record = body as Record<string, unknown>;
  const text = typeof record.text === "string" ? record.text.trim() : "";
  const url = typeof record.url === "string" ? record.url.trim() : "";
  const imageValue =
    typeof record.imageBase64 === "string"
      ? record.imageBase64.trim()
      : typeof record.image === "string"
        ? record.image.trim()
        : "";
  const mimeHint = typeof record.mimeType === "string" ? record.mimeType : undefined;

  if (!text && !url && !imageValue) {
    throw new ParseRecipeError("Provide recipe text, a recipe URL, or a photo.", 400);
  }

  if (text.length > MAX_TEXT_CHARS) {
    throw new ParseRecipeError("Recipe text is too long.", 400);
  }

  return {
    text: text || undefined,
    url: url || undefined,
    image: imageValue ? decodeImage(imageValue, mimeHint) : undefined,
  };
}

async function imageContentFromForm(form: FormData) {
  const entry = form.get("image") ?? form.get("file");
  if (!(entry instanceof File)) {
    throw new ParseRecipeError("Upload a recipe photo.", 400);
  }
  if (entry.size > MAX_IMAGE_BYTES) {
    throw new ParseRecipeError("Photo must be 8MB or smaller.", 413);
  }

  const mimeType = normalizeImageType(entry.type || "image/jpeg");
  const data = Buffer.from(await entry.arrayBuffer()).toString("base64");
  return imageContent({ data, mimeType });
}

function imageContent(image: { data: string; mimeType: string }) {
  return createUserContent([
    "Extract the single recipe visible in this photo of a recipe card or cookbook page.",
    createPartFromBase64(image.data, image.mimeType),
  ]);
}

function decodeImage(value: string, mimeHint?: string) {
  const dataUrl = value.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
  const mimeType = normalizeImageType(dataUrl?.[1] ?? mimeHint ?? "");
  const data = (dataUrl?.[2] ?? value).replace(/\s/g, "");

  if (!data || !/^[A-Za-z0-9+/=]+$/.test(data)) {
    throw new ParseRecipeError("Recipe photo must be base64 image data.", 400);
  }

  const bytes = Buffer.from(data, "base64").length;
  if (bytes > MAX_IMAGE_BYTES) {
    throw new ParseRecipeError("Photo must be 8MB or smaller.", 413);
  }

  return { data, mimeType };
}

function normalizeImageType(mimeType: string) {
  const normalized = mimeType.toLowerCase() === "image/jpg" ? "image/jpeg" : mimeType.toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.has(normalized)) {
    throw new ParseRecipeError("Upload a JPEG, PNG, WebP, GIF, or HEIC photo.", 400);
  }
  return normalized;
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

async function parseWithGemini(contents: string | ReturnType<typeof createUserContent>) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new ParseRecipeError("GEMINI_API_KEY is not configured.", 500);
  }

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents,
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

function attachSource(
  recipe: {
    title: string;
    ingredients: string[];
    instructions: string[];
    prepTime: string | number;
    servings: string | number;
    source: string;
  },
  pageUrl?: string,
) {
  const namedSource = recipe.source.trim();
  const source = namedSource || (pageUrl ? siteName(pageUrl) : "");
  return {
    ...recipe,
    source,
    sourceUrl: pageUrl ?? "",
  };
}

function siteName(pageUrl: string) {
  try {
    return new URL(pageUrl).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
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
