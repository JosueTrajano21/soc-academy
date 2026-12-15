import { z } from "zod";

const uuidSchema = z.string().uuid("Identificador inválido.");

export const slugSchema = z
  .string()
  .trim()
  .min(2, "Slug deve ter ao menos 2 caracteres.")
  .max(120, "Slug pode ter no máximo 120 caracteres.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use apenas letras minúsculas, números e hífens.",
  );

export function slugifyText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export const createRoadmapSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Título deve ter ao menos 3 caracteres.")
    .max(160, "Título pode ter no máximo 160 caracteres."),
  slug: slugSchema,
  description: z
    .string()
    .trim()
    .max(1200, "Descrição pode ter no máximo 1200 caracteres.")
    .default(""),
  status: z.enum(["active", "planned"]).default("planned"),
});

export const updateRoadmapSchema = z.object({
  roadmapId: uuidSchema,
  title: z
    .string()
    .trim()
    .min(3, "Título deve ter ao menos 3 caracteres.")
    .max(160, "Título pode ter no máximo 160 caracteres."),
  description: z
    .string()
    .trim()
    .max(1200, "Descrição pode ter no máximo 1200 caracteres.")
    .default(""),
  status: z.enum(["active", "planned"]),
});

export const roadmapIdSchema = z.object({
  roadmapId: uuidSchema,
});

export const createModuleSchema = z.object({
  roadmapId: uuidSchema,
  code: z
    .string()
    .trim()
    .min(2, "Código deve ter ao menos 2 caracteres (ex.: M10).")
    .max(16, "Código pode ter no máximo 16 caracteres."),
  title: z
    .string()
    .trim()
    .min(3, "Título deve ter ao menos 3 caracteres.")
    .max(180, "Título pode ter no máximo 180 caracteres."),
  description: z
    .string()
    .trim()
    .max(1200, "Descrição pode ter no máximo 1200 caracteres.")
    .default(""),
  practicalFocus: z
    .string()
    .trim()
    .max(500, "Foco prático pode ter no máximo 500 caracteres.")
    .default(""),
});

export const updateModuleSchema = z.object({
  moduleId: uuidSchema,
  roadmapId: uuidSchema,
  code: z
    .string()
    .trim()
    .min(2, "Código deve ter ao menos 2 caracteres.")
    .max(16, "Código pode ter no máximo 16 caracteres."),
  title: z
    .string()
    .trim()
    .min(3, "Título deve ter ao menos 3 caracteres.")
    .max(180, "Título pode ter no máximo 180 caracteres."),
  description: z
    .string()
    .trim()
    .max(1200, "Descrição pode ter no máximo 1200 caracteres.")
    .default(""),
  practicalFocus: z
    .string()
    .trim()
    .max(500, "Foco prático pode ter no máximo 500 caracteres.")
    .default(""),
});

export const reorderModuleSchema = z.object({
  roadmapId: uuidSchema,
  moduleId: uuidSchema,
  direction: z.enum(["up", "down"]),
});

export const moduleActionSchema = z.object({
  roadmapId: uuidSchema,
  moduleId: uuidSchema,
});

const topicCriteriaBase = z.object({
  requireTheory: z.boolean().default(true),
  requireActivity: z.boolean().default(false),
  requireAssessment: z.boolean().default(false),
});

export const createTopicSchema = topicCriteriaBase
  .extend({
    roadmapId: uuidSchema,
    moduleId: uuidSchema,
    code: z
      .string()
      .trim()
      .min(2, "Código deve ter ao menos 2 caracteres (ex.: 1.5).")
      .max(16, "Código pode ter no máximo 16 caracteres."),
    slug: slugSchema,
    title: z
      .string()
      .trim()
      .min(3, "Título deve ter ao menos 3 caracteres.")
      .max(220, "Título pode ter no máximo 220 caracteres."),
    description: z
      .string()
      .trim()
      .max(1500, "Descrição pode ter no máximo 1500 caracteres.")
      .default(""),
    objective: z
      .string()
      .trim()
      .max(600, "Objetivo pode ter no máximo 600 caracteres.")
      .default(""),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
    estimatedMinutes: z.coerce
      .number()
      .int("Use um número inteiro de minutos.")
      .min(15, "Carga estimada mínima é de 15 minutos.")
      .max(2400, "Carga estimada máxima é de 2400 minutos.")
      .default(60),
  })
  .refine(
    (data) => data.requireTheory || data.requireActivity || data.requireAssessment,
    {
      message: "Selecione ao menos um critério obrigatório de conclusão.",
      path: ["requireTheory"],
    },
  );

export const updateTopicSchema = topicCriteriaBase
  .extend({
    roadmapId: uuidSchema,
    topicId: uuidSchema,
    moduleId: uuidSchema,
    code: z
      .string()
      .trim()
      .min(2, "Código deve ter ao menos 2 caracteres.")
      .max(16, "Código pode ter no máximo 16 caracteres."),
    title: z
      .string()
      .trim()
      .min(3, "Título deve ter ao menos 3 caracteres.")
      .max(220, "Título pode ter no máximo 220 caracteres."),
    description: z
      .string()
      .trim()
      .max(1500, "Descrição pode ter no máximo 1500 caracteres.")
      .default(""),
    objective: z
      .string()
      .trim()
      .max(600, "Objetivo pode ter no máximo 600 caracteres.")
      .default(""),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]),
    estimatedMinutes: z.coerce
      .number()
      .int("Use um número inteiro de minutos.")
      .min(15, "Carga estimada mínima é de 15 minutos.")
      .max(2400, "Carga estimada máxima é de 2400 minutos."),
  })
  .refine(
    (data) => data.requireTheory || data.requireActivity || data.requireAssessment,
    {
      message: "Selecione ao menos um critério obrigatório de conclusão.",
      path: ["requireTheory"],
    },
  );

export const reorderTopicSchema = z.object({
  roadmapId: uuidSchema,
  topicId: uuidSchema,
  direction: z.enum(["up", "down"]),
});

export const topicActionSchema = z.object({
  roadmapId: uuidSchema,
  topicId: uuidSchema,
});

export const addDependencySchema = z
  .object({
    roadmapId: uuidSchema,
    topicId: uuidSchema,
    prerequisiteTopicId: uuidSchema,
  })
  .refine((data) => data.topicId !== data.prerequisiteTopicId, {
    message: "Um tópico não pode depender de si mesmo.",
    path: ["prerequisiteTopicId"],
  });

export const removeDependencySchema = z.object({
  roadmapId: uuidSchema,
  dependencyId: uuidSchema,
});

export const startTopicSchema = z.object({
  roadmapId: uuidSchema,
  topicId: uuidSchema,
});

export const toggleTheorySchema = z.object({
  roadmapId: uuidSchema,
  topicId: uuidSchema,
  completed: z.boolean(),
});

export const manualUnlockSchema = z.object({
  roadmapId: uuidSchema,
  topicId: uuidSchema,
  reason: z
    .string()
    .trim()
    .min(10, "Informe uma justificativa objetiva com ao menos 10 caracteres.")
    .max(500, "A justificativa pode ter no máximo 500 caracteres."),
});
