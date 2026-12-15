import { randomBytes } from "node:crypto";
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

describe.skipIf(!hasSupabaseConfig)(
  "Supabase RLS & single-user boundary (integration)",
  () => {
    const anonClient = createClient<Database>(supabaseUrl ?? "", publishableKey ?? "", {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    it("bloqueia leitura anônima em public.profiles", async () => {
      const { data, error } = await anonClient.from("profiles").select("*");
      const blocked = Boolean(error) || (Array.isArray(data) && data.length === 0);
      expect(blocked).toBe(true);
    });

    it("bloqueia inserção anônima em public.profiles", async () => {
      const { error } = await anonClient.from("profiles").insert({
        id: "00000000-0000-4000-8000-000000000123",
        email: "anon-attempt@example.com",
        display_name: "Anon Attempt",
      });
      expect(error).not.toBeNull();
    });

    it("bloqueia atualização anônima em public.profiles", async () => {
      const { data, error } = await anonClient
        .from("profiles")
        .update({ display_name: "Tampered" })
        .eq("email", "josuedev.trajano@gmail.com")
        .select();

      const blocked = Boolean(error) || (Array.isArray(data) && data.length === 0);
      expect(blocked).toBe(true);
    });

    it("bloqueia cadastro de e-mail não autorizado no banco de dados", async () => {
      const randomEmail = `unauth-${randomBytes(6).toString("hex")}@example.com`;
      const randomPassword = `${randomBytes(18).toString("base64url")}Aa1!`;

      const { error } = await anonClient.auth.signUp({
        email: randomEmail,
        password: randomPassword,
      });

      expect(error).not.toBeNull();
    });
  },
);
