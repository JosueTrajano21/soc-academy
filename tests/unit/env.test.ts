import { describe, expect, it } from "vitest";
import { getNtfyEnv, getPublicEnv, getSupabaseEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

describe("env validation (Zod)", () => {
  describe("getPublicEnv", () => {
    it("retorna valores padrão seguros quando variáveis opcionais não estão definidas", () => {
      const result = getPublicEnv({});
      expect(result).toEqual({
        appName: "SOC Academy",
        appUrl: "http://localhost:3000",
      });
    });

    it("aceita URLs HTTP e HTTPS válidas e remove espaços extras", () => {
      const result = getPublicEnv({
        NEXT_PUBLIC_APP_NAME: "  SOC Academy Prod  ",
        NEXT_PUBLIC_APP_URL: "  https://soc-academy.example.com  ",
      });
      expect(result).toEqual({
        appName: "SOC Academy Prod",
        appUrl: "https://soc-academy.example.com",
      });
    });

    it("rejeita protocolos não HTTP/HTTPS em NEXT_PUBLIC_APP_URL", () => {
      expect(() =>
        getPublicEnv({
          NEXT_PUBLIC_APP_URL: "javascript:alert(1)",
        }),
      ).toThrow(AppError);

      expect(() =>
        getPublicEnv({
          NEXT_PUBLIC_APP_URL: "ftp://example.com",
        }),
      ).toThrow(AppError);
    });
  });

  describe("getNtfyEnv", () => {
    const strongTopic = "soc-academy-a1b2c3d4e5f60718293a4b5c";

    it("normaliza barra final no servidor e aceita tópico longo e aleatório", () => {
      const result = getNtfyEnv({
        NTFY_SERVER: "https://ntfy.sh///",
        NTFY_TOPIC: strongTopic,
      });

      expect(result).toEqual({
        server: "https://ntfy.sh",
        topic: strongTopic,
        token: undefined,
      });
    });

    it("preserva NTFY_TOKEN opcional quando informado", () => {
      const result = getNtfyEnv({
        NTFY_SERVER: "https://ntfy.sh",
        NTFY_TOPIC: strongTopic,
        NTFY_TOKEN: "tk_example_token_value",
      });

      expect(result.token).toBe("tk_example_token_value");
    });

    it("rejeita tópicos curtos/previsíveis com menos de 16 caracteres", () => {
      expect(() =>
        getNtfyEnv({
          NTFY_SERVER: "https://ntfy.sh",
          NTFY_TOPIC: "soc-curto",
        }),
      ).toThrow(AppError);
    });

    it("rejeita caracteres inválidos no tópico ou URL inválida no servidor", () => {
      expect(() =>
        getNtfyEnv({
          NTFY_SERVER: "not-a-url",
          NTFY_TOPIC: strongTopic,
        }),
      ).toThrow(AppError);

      expect(() =>
        getNtfyEnv({
          NTFY_SERVER: "https://ntfy.sh",
          NTFY_TOPIC: "soc-academy/with/path/traversal",
        }),
      ).toThrow(AppError);
    });
  });

  describe("getSupabaseEnv", () => {
    it("aceita URL HTTPS e Publishable Key válidas normalizando barra final", () => {
      const result = getSupabaseEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co///",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_valid_key_1234567890",
      });

      expect(result).toEqual({
        url: "https://example.supabase.co",
        publishableKey: "sb_publishable_valid_key_1234567890",
      });
    });

    it("bloqueia chave secreta sb_secret_ na variável pública", () => {
      expect(() =>
        getSupabaseEnv({
          NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_never_allow_in_public_env",
        }),
      ).toThrow(AppError);
    });

    it("rejeita URL ausente/inválida ou chave muito curta", () => {
      expect(() =>
        getSupabaseEnv({
          NEXT_PUBLIC_SUPABASE_URL: "",
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_valid_key_1234567890",
        }),
      ).toThrow(AppError);

      expect(() =>
        getSupabaseEnv({
          NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "short",
        }),
      ).toThrow(AppError);
    });
  });
});
