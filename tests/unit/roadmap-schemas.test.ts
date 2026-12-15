import { describe, expect, it } from "vitest";
import {
  addDependencySchema,
  createModuleSchema,
  createRoadmapSchema,
  createTopicSchema,
  manualUnlockSchema,
  slugifyText,
} from "@/features/roadmaps/schemas";

const UUID_A = "00000000-0000-4000-8000-000000000001";
const UUID_B = "00000000-0000-4000-8000-000000000002";
const UUID_C = "00000000-0000-4000-8000-000000000003";

describe("Schemas Zod do motor de roadmaps", () => {
  it("normaliza slugs corretamente com slugifyText", () => {
    expect(slugifyText("M01 — Fundamentos & Segurança (SOC N1)")).toBe(
      "m01-fundamentos-seguranca-soc-n1",
    );
  });

  it("valida criação de roadmap e rejeita slug fora do padrão", () => {
    expect(
      createRoadmapSchema.safeParse({
        title: "Formação Blue Team",
        slug: "formacao-blue-team",
        description: "Descrição válida",
        status: "active",
      }).success,
    ).toBe(true);

    expect(
      createRoadmapSchema.safeParse({
        title: "Ok",
        slug: "Slug Invalido!",
      }).success,
    ).toBe(false);
  });

  it("exige ao menos um critério obrigatório de conclusão ao criar tópico", () => {
    const invalid = createTopicSchema.safeParse({
      roadmapId: UUID_A,
      moduleId: UUID_B,
      code: "1.5",
      slug: "1-5-topico-teste",
      title: "Tópico de Teste",
      requireTheory: false,
      requireActivity: false,
      requireAssessment: false,
    });
    expect(invalid.success).toBe(false);

    const valid = createTopicSchema.safeParse({
      roadmapId: UUID_A,
      moduleId: UUID_B,
      code: "1.5",
      slug: "1-5-topico-teste",
      title: "Tópico de Teste",
      requireTheory: true,
      requireActivity: false,
      requireAssessment: true,
    });
    expect(valid.success).toBe(true);
  });

  it("rejeita auto dependência no schema de dependências", () => {
    const res = addDependencySchema.safeParse({
      roadmapId: UUID_A,
      topicId: UUID_B,
      prerequisiteTopicId: UUID_B,
    });
    expect(res.success).toBe(false);

    const ok = addDependencySchema.safeParse({
      roadmapId: UUID_A,
      topicId: UUID_B,
      prerequisiteTopicId: UUID_C,
    });
    expect(ok.success).toBe(true);
  });

  it("exige justificativa mínima de 10 caracteres na liberação manual", () => {
    expect(
      manualUnlockSchema.safeParse({
        roadmapId: UUID_A,
        topicId: UUID_B,
        reason: "curto",
      }).success,
    ).toBe(false);

    expect(
      manualUnlockSchema.safeParse({
        roadmapId: UUID_A,
        topicId: UUID_B,
        reason: "Experiência prévia comprovada em monitoramento SIEM.",
      }).success,
    ).toBe(true);
  });

  it("valida criação de módulo", () => {
    expect(
      createModuleSchema.safeParse({
        roadmapId: UUID_A,
        code: "M10",
        title: "Detecção em Nuvem",
      }).success,
    ).toBe(true);
  });
});
