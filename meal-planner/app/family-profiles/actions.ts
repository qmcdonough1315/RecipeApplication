"use server";

import { createClient } from "@/lib/supabase/server";

export type FamilyMember = {
  id: string;
  name: string;
  preferences: string[];
  allergies: string[];
};

export async function listFamilyMembers(): Promise<{ members: FamilyMember[]; error?: string }> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("family_members")
      .select("id, name, likes, dislikes")
      .order("created_at", { ascending: true });

    if (error) {
      return { members: [], error: error.message };
    }

    return {
      members: (data ?? []).map((row) => ({
        id: String(row.id),
        name: row.name?.trim() || "Unnamed",
        preferences: linesOf(row.likes),
        allergies: linesOf(row.dislikes),
      })),
    };
  } catch (error) {
    return {
      members: [],
      error: error instanceof Error ? error.message : "Could not load family members.",
    };
  }
}

export async function saveFamilyMember(input: {
  id?: string;
  name: string;
  preferences: string[];
  allergies: string[];
}) {
  const name = input.name.trim();
  if (!name) return { error: "A name is required." };

  try {
    const supabase = createClient();
    const row = {
      name,
      likes: input.preferences,
      dislikes: input.allergies,
    };

    if (input.id) {
      const { error } = await supabase.from("family_members").update(row).eq("id", input.id);
      if (error) return { error: error.message };
      return { member: { id: input.id, name, preferences: input.preferences, allergies: input.allergies } };
    }

    const { data, error } = await supabase
      .from("family_members")
      .insert(row)
      .select("id")
      .single();

    if (error) return { error: error.message };
    return {
      member: {
        id: String(data.id),
        name,
        preferences: input.preferences,
        allergies: input.allergies,
      },
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not save that family member.",
    };
  }
}

export async function deleteFamilyMember(id: string) {
  if (!id) return { error: "A member id is required." };

  try {
    const supabase = createClient();
    const { error } = await supabase.from("family_members").delete().eq("id", id);
    if (error) return { error: error.message };
    return {};
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not delete that family member.",
    };
  }
}

function linesOf(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}
