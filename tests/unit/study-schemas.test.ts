import { describe, expect, it } from "vitest";
import {
  createResourceSchema,
  linkTopicResourceSchema,
  upsertTopicContentSchema,
} from "@/features/study/schemas";

const UUID_TOPIC = "00000000-0000-4000-8000-000000000011";
const UUID_RES = "00000000-0000-4000-8000-000000000022";

describe("Schemas Zod de Conteúdo Educacional e Biblioteca", () => {
  it("permite salvar rascunho vazio mas exige corpo técnico completo para publicação", () => {
    const draftOk = upsertTopicContentSchema.safeParse({
      topicId: UUID_TOPIC,
      status: "draft",
      summary: "Em elaboração",
      bodyMarkdown: "",
      learningObjectives: [],
      keyTakeaways: [],
      estimatedReadMinutes: null,
    });
    expect(draftOk.success).toBe(true);

    const shortPublish = upsertTopicContentSchema.safeParse({
      topicId: UUID_TOPIC,
      status: "published",
      summary: "Resumo",
      bodyMarkdown: "Texto curto demais",
      learningObjectives: [],
      keyTakeaways: [],
      estimatedReadMinutes: 10,
    });
    expect(shortPublish.success).toBe(false);

    const validPublish = upsertTopicContentSchema.safeParse({
      topicId: UUID_TOPIC,
      status: "published",
      summary: "Resumo técnico do tópico.",
      bodyMarkdown:
        "Conteúdo técnico aprofundado sobre User Mode e Kernel Mode. ".repeat(5),
      learningObjectives: ["Compreender anéis de privilégio no sistema operacional."],
      keyTakeaways: ["User Mode isola espaço virtual de endereçamento."],
      estimatedReadMinutes: 35,
    });
    expect(validPublish.success).toBe(true);
  });

  it("valida recursos da Biblioteca e bloqueia URLs não HTTP/HTTPS", () => {
    const xssUrl = createResourceSchema.safeParse({
      title: "Recurso Malicioso",
      description: "Tentativa de esquema inválido em recurso externo.",
      url: "javascript:alert(document.cookie)",
      institution: "Teste",
      sourceLabel: "Teste",
      category: "official_docs",
      materialType: "documentation",
    });
    expect(xssUrl.success).toBe(false);

    const validResource = createResourceSchema.safeParse({
      title: "MITRE ATT&CK — Process Injection (T1055)",
      description:
        "Referência oficial de técnicas de injeção de código em processos legítimos.",
      url: "https://attack.mitre.org/techniques/T1055/",
      institution: "MITRE ATT&CK",
      sourceLabel: "Framework Oficial",
      category: "frameworks",
      materialType: "framework",
      level: "intermediate",
      language: "en",
      isOfficial: true,
      topicIds: [UUID_TOPIC],
      relationRole: "primary_reference",
    });
    expect(validResource.success).toBe(true);
  });

  it("valida vinculação N:N entre recurso e tópico", () => {
    expect(
      linkTopicResourceSchema.safeParse({
        topicId: UUID_TOPIC,
        resourceId: UUID_RES,
        relationRole: "official_doc",
      }).success,
    ).toBe(true);
  });
});
