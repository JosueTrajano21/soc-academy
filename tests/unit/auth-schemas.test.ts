import { describe, expect, it } from "vitest";
import {
  loginSchema,
  passwordRecoverySchema,
  updatePasswordSchema,
} from "@/features/auth/schemas";
import { sanitizeNextPath } from "@/lib/auth/session";

describe("auth schemas and redirect sanitization", () => {
  describe("loginSchema", () => {
    it("normaliza e-mail para minúsculas e aceita credenciais preenchidas", () => {
      const parsed = loginSchema.safeParse({
        email: "  JosueDev.Trajano@Gmail.COM ",
        password: "ExamplePassword123",
      });

      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.email).toBe("josuedev.trajano@gmail.com");
      }
    });

    it("rejeita e-mail inválido ou senha vazia", () => {
      expect(
        loginSchema.safeParse({ email: "invalido", password: "abc" }).success,
      ).toBe(false);
      expect(
        loginSchema.safeParse({ email: "user@example.com", password: "" }).success,
      ).toBe(false);
    });
  });

  describe("passwordRecoverySchema", () => {
    it("valida e-mail para solicitação de link de recuperação", () => {
      expect(
        passwordRecoverySchema.safeParse({ email: "user@example.com" }).success,
      ).toBe(true);
      expect(passwordRecoverySchema.safeParse({ email: "" }).success).toBe(false);
    });
  });

  describe("updatePasswordSchema", () => {
    it("exige senha forte (10+ chars, maiúscula, minúscula, número) e confirmação igual", () => {
      expect(
        updatePasswordSchema.safeParse({
          password: "StrongPassword123",
          confirmPassword: "StrongPassword123",
        }).success,
      ).toBe(true);

      expect(
        updatePasswordSchema.safeParse({
          password: "short1A",
          confirmPassword: "short1A",
        }).success,
      ).toBe(false);

      expect(
        updatePasswordSchema.safeParse({
          password: "alllowercase123",
          confirmPassword: "alllowercase123",
        }).success,
      ).toBe(false);

      expect(
        updatePasswordSchema.safeParse({
          password: "StrongPassword123",
          confirmPassword: "DifferentPassword123",
        }).success,
      ).toBe(false);
    });
  });

  describe("sanitizeNextPath (anti-Open Redirect)", () => {
    it("permite rotas internas válidas", () => {
      expect(sanitizeNextPath("/")).toBe("/");
      expect(sanitizeNextPath("/auth/update-password")).toBe("/auth/update-password");
      expect(sanitizeNextPath("/roadmaps/soc-n1")).toBe("/roadmaps/soc-n1");
    });

    it("bloqueia URLs externas, protocol-relative e barras invertidas", () => {
      expect(sanitizeNextPath("https://evil.example.com")).toBe("/");
      expect(sanitizeNextPath("//evil.example.com")).toBe("/");
      expect(sanitizeNextPath("/\\evil.example.com")).toBe("/");
      expect(sanitizeNextPath("/ok\r\nSet-Cookie: evil=1")).toBe("/");
      expect(sanitizeNextPath(null)).toBe("/");
    });
  });
});
