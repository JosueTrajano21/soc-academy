import { z } from "zod";

export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "O nome de exibição deve ter pelo menos 2 caracteres.")
    .max(80, "O nome de exibição deve ter no máximo 80 caracteres."),
  roleTitle: z
    .string()
    .trim()
    .min(2, "O cargo ou título deve ter pelo menos 2 caracteres.")
    .max(80, "O cargo ou título deve ter no máximo 80 caracteres."),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
