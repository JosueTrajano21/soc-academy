import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Database } from "@/types/database.types";

function loadLocalEnv(): Record<string, string> {
  const envPath = resolve(process.cwd(), ".env.local");
  const values: Record<string, string> = {};
  if (!existsSync(envPath)) return values;

  for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const idx = line.indexOf("=");
    if (idx === -1) continue;
    values[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return values;
}

const localEnv = loadLocalEnv();
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || localEnv.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  localEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const hasSupabaseConfig = Boolean(supabaseUrl && publishableKey);

const PHASE6_TABLES = [
  "topic_contents",
  "topic_lessons",
  "lesson_progress",
  "resources",
  "topic_resources",
] as const;

describe.skipIf(!hasSupabaseConfig)(
  "Supabase RLS nas tabelas de Conteúdo e Biblioteca (integration)",
  () => {
    const anonClient = createClient<Database>(supabaseUrl ?? "", publishableKey ?? "", {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    for (const table of PHASE6_TABLES) {
      it(`bloqueia leitura anônima em public.${table}`, async () => {
        const { data, error } = await anonClient.from(table).select("*");
        const blocked = Boolean(error) || (Array.isArray(data) && data.length === 0);
        expect(blocked).toBe(true);
      });
    }

    it("bloqueia inserção anônima em public.topic_contents", async () => {
      const { error } = await anonClient.from("topic_contents").insert({
        user_id: "00000000-0000-4000-8000-000000000123",
        topic_id: "00000000-0000-4000-8000-000000000456",
        status: "draft",
      });
      expect(error).not.toBeNull();
    });

    it("bloqueia inserção anônima em public.resources", async () => {
      const { error } = await anonClient.from("resources").insert({
        user_id: "00000000-0000-4000-8000-000000000123",
        title: "Tentativa anônima",
        url: "https://example.com",
        category: "official_docs",
        material_type: "documentation",
      });
      expect(error).not.toBeNull();
    });

    it("bloqueia exclusão anônima em public.topic_resources", async () => {
      const { data, error } = await anonClient
        .from("topic_resources")
        .delete()
        .neq("id", "00000000-0000-4000-8000-000000000000")
        .select();
      const blocked = Boolean(error) || (Array.isArray(data) && data.length === 0);
      expect(blocked).toBe(true);
    });

    it("bloqueia inserção anônima em public.topic_lessons", async () => {
      const { error } = await anonClient.from("topic_lessons").insert({
        user_id: "00000000-0000-4000-8000-000000000123",
        topic_id: "00000000-0000-4000-8000-000000000456",
        slug: "tentativa-anonima",
        title: "Tentativa anônima",
        status: "draft",
      });
      expect(error).not.toBeNull();
    });

    it("bloqueia inserção anônima em public.lesson_progress", async () => {
      const { error } = await anonClient.from("lesson_progress").insert({
        user_id: "00000000-0000-4000-8000-000000000123",
        topic_id: "00000000-0000-4000-8000-000000000456",
        lesson_id: "00000000-0000-4000-8000-000000000789",
        completed: true,
      });
      expect(error).not.toBeNull();
    });
  },
);
