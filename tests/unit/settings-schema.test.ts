import { describe, expect, it } from "vitest";
import { updateProfileSchema } from "@/features/settings/schemas";
import { getUserInitials } from "@/lib/utils";

describe("settings schema and user initials", () => {
  describe("updateProfileSchema", () => {
    it("aceita displayName e roleTitle válidos removendo espaços extras", () => {
      const parsed = updateProfileSchema.safeParse({
        displayName: "  Josué Trajano  ",
        roleTitle: "  Analista SOC N1  ",
      });

      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data).toEqual({
          displayName: "Josué Trajano",
          roleTitle: "Analista SOC N1",
        });
      }
    });

    it("rejeita campos curtos demais ou acima do limite", () => {
      expect(
        updateProfileSchema.safeParse({
          displayName: "J",
          roleTitle: "SOC Analyst",
        }).success,
      ).toBe(false);

      expect(
        updateProfileSchema.safeParse({
          displayName: "Josué",
          roleTitle: "A".repeat(81),
        }).success,
      ).toBe(false);
    });
  });

  describe("getUserInitials", () => {
    it("gera iniciais corretamente para nomes compostos, simples e vazios", () => {
      expect(getUserInitials("Josué Trajano")).toBe("JT");
      expect(getUserInitials("Josué Felipe Trajano")).toBe("JT");
      expect(getUserInitials("Josué")).toBe("JO");
      expect(getUserInitials("   ")).toBe("SA");
    });
  });
});
