import { z } from "zod";
import { AppError } from "@/lib/errors";

export interface PublicEnv {
  appName: string;
  appUrl: string;
}

export interface SupabaseEnv {
  url: string;
  publishableKey: string;
}

export interface NtfyEnv {
  server: string;
  topic: string;
  token?: string;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const httpUrlSchema = z.string().trim().refine(isValidHttpUrl, {
  message: "Deve ser uma URL HTTP ou HTTPS válida.",
});

const publicEnvSchema = z.object({
  appName: z.string().trim().min(1, "NEXT_PUBLIC_APP_NAME não pode ser vazio."),
  appUrl: httpUrlSchema,
});

const supabaseEnvSchema = z.object({
  url: httpUrlSchema.transform((value) => value.replace(/\/+$/, "")),
  publishableKey: z
    .string()
    .trim()
    .min(20, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY está ausente ou inválida.")
    .refine(
      (value) => !value.startsWith("sb_secret_"),
      "Chave secreta do Supabase não pode ser utilizada em NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    ),
});

const ntfyEnvSchema = z.object({
  server: httpUrlSchema.transform((value) => value.replace(/\/+$/, "")),
  topic: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9_-]{16,64}$/,
      "A variável NTFY_TOPIC deve conter entre 16 e 64 caracteres não previsíveis (alfanuméricos, hífen ou sublinhado).",
    ),
  token: z
    .string()
    .trim()
    .transform((value) => (value.length > 0 ? value : undefined))
    .optional(),
});

export function getPublicEnv(
  env: Record<string, string | undefined> = process.env,
): PublicEnv {
  const parsed = publicEnvSchema.safeParse({
    appName: env.NEXT_PUBLIC_APP_NAME?.trim() || "SOC Academy",
    appUrl: env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000",
  });

  if (!parsed.success) {
    throw new AppError(
      "ENV_INVALID",
      parsed.error.issues[0]?.message ?? "Configuração pública de ambiente inválida.",
      500,
    );
  }

  return parsed.data;
}

export function getSupabaseEnv(
  env: Record<string, string | undefined> = process.env,
): SupabaseEnv {
  const parsed = supabaseEnvSchema.safeParse({
    url: env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  });

  if (!parsed.success) {
    throw new AppError(
      "ENV_INVALID",
      parsed.error.issues[0]?.message ??
        "Configuração do Supabase inválida ou ausente.",
      500,
    );
  }

  return parsed.data;
}

export function getNtfyEnv(
  env: Record<string, string | undefined> = process.env,
): NtfyEnv {
  const parsed = ntfyEnvSchema.safeParse({
    server: env.NTFY_SERVER ?? "",
    topic: env.NTFY_TOPIC ?? "",
    token: env.NTFY_TOKEN,
  });

  if (!parsed.success) {
    throw new AppError(
      "ENV_INVALID",
      parsed.error.issues[0]?.message ?? "Configuração de ambiente do ntfy inválida.",
      500,
    );
  }

  return parsed.data;
}
