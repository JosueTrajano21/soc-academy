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

const ROADMAP_TABLES = [
  "roadmaps",
  "modules",
  "topics",
  "topic_dependencies",
  "topic_progress",
] as const;

describe.skipIf(!hasSupabaseConfig)(
  "Supabase RLS em todas as tabelas do Motor de Roadmaps (integration)",
  () => {
    const anonClient = createClient<Database>(supabaseUrl ?? "", publishableKey ?? "", {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    for (const table of ROADMAP_TABLES) {
      it(`bloqueia leitura anônima em public.${table}`, async () => {
        const { data, error } = await anonClient.from(table).select("*");
        const blocked = Boolean(error) || (Array.isArray(data) && data.length === 0);
        expect(blocked).toBe(true);
      });
    }

    it("bloqueia inserção anônima em public.roadmaps", async () => {
      const { error } = await anonClient.from("roadmaps").insert({
        user_id: "00000000-0000-4000-8000-000000000123",
        slug: "anon-attempt-roadmap",
        title: "Tentativa não autorizada",
      });
      expect(error).not.toBeNull();
    });

    it("bloqueia atualização anônima em public.topic_progress", async () => {
      const { data, error } = await anonClient
        .from("topic_progress")
        .update({ status: "completed", theory_completed: true })
        .eq("status", "available")
        .select();

      const blocked = Boolean(error) || (Array.isArray(data) && data.length === 0);
      expect(blocked).toBe(true);
    });

    it("bloqueia exclusão anônima em public.topic_dependencies", async () => {
      const { data, error } = await anonClient
        .from("topic_dependencies")
        .delete()
        .neq("id", "00000000-0000-4000-8000-000000000000")
        .select();

      const blocked = Boolean(error) || (Array.isArray(data) && data.length === 0);
      expect(blocked).toBe(true);
    });
  },
);
