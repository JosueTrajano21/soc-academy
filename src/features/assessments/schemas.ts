import { z } from "zod";
import {
  ALLOWED_EVIDENCE_MIME_TYPES,
  MAX_EVIDENCE_FILES_PER_SUBMISSION,
  MAX_EVIDENCE_SIZE_BYTES,
} from "./domain/evidence";

const uuidSchema = z.string().uuid("Identificador inválido.");

export const startAssessmentAttemptSchema = z.object({
  roadmapId: uuidSchema,
  assessmentId: uuidSchema,
});

export const saveAttemptAnswerSchema = z.object({
  attemptId: uuidSchema,
  questionId: uuidSchema,
  selectedOptionId: uuidSchema,
});

export const submitAssessmentAttemptSchema = z.object({
  roadmapId: uuidSchema,
  attemptId: uuidSchema,
  answers: z
    .array(
      z.object({
        questionId: uuidSchema,
        selectedOptionId: uuidSchema,
      }),
    )
    .min(1, "Envie ao menos uma resposta para correção.")
    .max(100, "Quantidade de respostas excede o limite suportado."),
});

export const evidenceFileMetadataSchema = z.object({
  path: z.string().trim().min(10).max(320),
  fileName: z.string().trim().min(3).max(180),
  mimeType: z
    .string()
    .trim()
    .refine((val) => ALLOWED_EVIDENCE_MIME_TYPES.has(val), {
      message: "Tipo MIME de evidência não permitido.",
    }),
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(MAX_EVIDENCE_SIZE_BYTES, "Arquivo excede 5 MB."),
  uploadedAt: z.string().trim().min(10).max(64),
});

export const submitActivitySchema = z.object({
  roadmapId: uuidSchema,
  activityId: uuidSchema,
  responseMarkdown: z
    .string()
    .trim()
    .min(
      40,
      "Descreva sua execução e análise técnica com pelo menos 40 caracteres para comprovar o laboratório.",
    )
    .max(40000, "O relatório excede o limite de 40.000 caracteres."),
  checklistConfirmations: z
    .array(z.string().trim().min(1).max(400))
    .max(20)
    .default([]),
  evidenceFiles: z
    .array(evidenceFileMetadataSchema)
    .max(
      MAX_EVIDENCE_FILES_PER_SUBMISSION,
      `É permitido anexar no máximo ${MAX_EVIDENCE_FILES_PER_SUBMISSION} arquivos de evidência por entrega.`,
    )
    .default([]),
});

export const reviewActivitySubmissionSchema = z.object({
  roadmapId: uuidSchema,
  submissionId: uuidSchema,
  decision: z.enum(["approved", "revision_requested"]),
  evaluatorFeedback: z
    .string()
    .trim()
    .min(
      10,
      "Registre um feedback objetivo (mínimo 10 caracteres) justificando a avaliação da entrega.",
    )
    .max(4000, "Feedback pode ter no máximo 4000 caracteres."),
});

export const signedEvidenceUrlSchema = z.object({
  path: z.string().trim().min(10, "Caminho de evidência inválido.").max(320),
});
