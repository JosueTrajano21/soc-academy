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

const PHASE7_TABLES = [
  "activities",
  "activity_submissions",
  "assessments",
  "questions",
  "question_options",
  "assessment_attempts",
  "attempt_answers",
] as const;

describe.skipIf(!hasSupabaseConfig)(
  "Supabase RLS nas tabelas da Fase 7 e Storage privado (integration)",
  () => {
    const anonClient = createClient<Database>(supabaseUrl ?? "", publishableKey ?? "", {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    for (const table of PHASE7_TABLES) {
      it(`bloqueia leitura anônima em public.${table}`, async () => {
        const { data, error } = await anonClient.from(table).select("*");
        const blocked = Boolean(error) || (Array.isArray(data) && data.length === 0);
        expect(blocked).toBe(true);
      });
    }

    it("bloqueia inserção anônima em public.assessment_attempts", async () => {
      const { error } = await anonClient.from("assessment_attempts").insert({
        user_id: "00000000-0000-4000-8000-000000000123",
        assessment_id: "00000000-0000-4000-8000-000000000456",
        topic_id: "00000000-0000-4000-8000-000000000789",
        status: "submitted",
        score_percent: 100,
        passed: true,
      });
      expect(error).not.toBeNull();
    });

    it("bloqueia inserção anônima em public.activity_submissions", async () => {
      const { error } = await anonClient.from("activity_submissions").insert({
        user_id: "00000000-0000-4000-8000-000000000123",
        activity_id: "00000000-0000-4000-8000-000000000456",
        topic_id: "00000000-0000-4000-8000-000000000789",
        response_markdown: "Tentativa anônima de inserção direta.",
      });
      expect(error).not.toBeNull();
    });

    it("bloqueia upload e listagem anônimos no bucket privado activity-evidences", async () => {
      const uploadRes = await anonClient.storage
        .from("activity-evidences")
        .upload("anon/test.txt", new Uint8Array([65, 66, 67]), {
          contentType: "text/plain",
        });
      expect(uploadRes.error).not.toBeNull();

      const listRes = await anonClient.storage.from("activity-evidences").list("");
      const blocked =
        Boolean(listRes.error) ||
        (Array.isArray(listRes.data) && listRes.data.length === 0);
      expect(blocked).toBe(true);
    });
  },
);
