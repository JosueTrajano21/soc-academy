import { z } from "zod";
import { sanitizeExternalUrl } from "./domain/markdown";

const uuidSchema = z.string().uuid("Identificador inválido.");

export const safeExternalUrlSchema = z
  .string()
  .trim()
  .min(10, "Informe uma URL completa iniciando com https:// ou http://.")
  .max(2048, "URL excede o limite de 2048 caracteres.")
  .refine((val) => sanitizeExternalUrl(val) !== null, {
    message: "URL inválida. Utilize exclusivamente endereços HTTP ou HTTPS válidos.",
  });

export const resourceCategorySchema = z.enum([
  "official_docs",
  "security_tools",
  "technical_guides",
  "frameworks",
  "courses_platforms",
  "reference_articles",
  "labs_practice",
]);

export const resourceMaterialTypeSchema = z.enum([
  "documentation",
  "guide",
  "framework",
  "tool",
  "course",
  "article",
  "lab",
  "video",
  "book",
  "repository",
]);

export const topicResourceRoleSchema = z.enum([
  "primary_reference",
  "official_doc",
  "complementary",
  "practice_lab",
]);

export const upsertTopicContentSchema = z
  .object({
    topicId: uuidSchema,
    status: z.enum(["draft", "published"]).default("draft"),
    summary: z
      .string()
      .trim()
      .max(600, "Resumo pode ter no máximo 600 caracteres.")
      .default(""),
    bodyMarkdown: z
      .string()
      .trim()
      .max(120000, "Conteúdo excede o limite máximo suportado.")
      .default(""),
    learningObjectives: z.array(z.string().trim().min(5).max(320)).max(12).default([]),
    keyTakeaways: z.array(z.string().trim().min(5).max(320)).max(12).default([]),
    estimatedReadMinutes: z
      .union([
        z.null(),
        z.coerce
          .number()
          .int("Informe um número inteiro de minutos.")
          .min(5, "Tempo estimado mínimo é 5 minutos.")
          .max(600, "Tempo estimado máximo é 600 minutos."),
      ])
      .default(null),
    editorialNotes: z
      .string()
      .trim()
      .max(1000, "Notas editoriais podem ter no máximo 1000 caracteres.")
      .default(""),
  })
  .refine(
    (data) => data.status !== "published" || data.bodyMarkdown.trim().length >= 100,
    {
      message:
        "Para publicar um conteúdo, preencha o corpo técnico em Markdown (mínimo de 100 caracteres).",
      path: ["bodyMarkdown"],
    },
  );

export const archiveTopicContentSchema = z.object({
  contentId: uuidSchema,
  topicId: uuidSchema,
});

export const createResourceSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Título deve ter ao menos 3 caracteres.")
    .max(200, "Título pode ter no máximo 200 caracteres."),
  description: z
    .string()
    .trim()
    .min(10, "Informe uma descrição objetiva com ao menos 10 caracteres.")
    .max(1000, "Descrição pode ter no máximo 1000 caracteres."),
  url: safeExternalUrlSchema,
  institution: z
    .string()
    .trim()
    .min(2, "Informe a instituição ou autoria da fonte.")
    .max(140, "Instituição pode ter no máximo 140 caracteres."),
  sourceLabel: z
    .string()
    .trim()
    .min(2, "Identifique o tipo de fonte (ex.: Documentação Oficial).")
    .max(100, "Identificação da fonte pode ter no máximo 100 caracteres."),
  category: resourceCategorySchema,
  materialType: resourceMaterialTypeSchema,
  level: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  language: z.enum(["pt-BR", "en", "es"]).default("en"),
  isOfficial: z.boolean().default(true),
  topicIds: z.array(uuidSchema).max(20).default([]),
  relationRole: topicResourceRoleSchema.default("complementary"),
});

export const updateResourceSchema = createResourceSchema
  .omit({
    topicIds: true,
    relationRole: true,
  })
  .extend({
    resourceId: uuidSchema,
  });

export const resourceIdSchema = z.object({
  resourceId: uuidSchema,
});

export const linkTopicResourceSchema = z.object({
  topicId: uuidSchema,
  resourceId: uuidSchema,
  relationRole: topicResourceRoleSchema.default("complementary"),
});

export const unlinkTopicResourceSchema = z.object({
  linkId: uuidSchema,
});

export const toggleLessonCompletionSchema = z.object({
  roadmapId: uuidSchema,
  topicId: uuidSchema,
  lessonId: uuidSchema,
  completed: z.boolean(),
});
