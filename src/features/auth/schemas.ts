import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Informe um endereço de e-mail válido."),
  password: z
    .string()
    .min(1, "Informe sua senha para entrar.")
    .max(128, "Senha excede o limite permitido."),
});

export const passwordRecoverySchema = z.object({
  email: z.string().trim().toLowerCase().email("Informe um endereço de e-mail válido."),
});

export const updatePasswordSchema = z
  .object({
    password: z
      .string()
      .min(10, "A nova senha deve ter no mínimo 10 caracteres.")
      .max(128, "A senha excede o limite de 128 caracteres.")
      .regex(/[A-Z]/, "A senha deve conter ao menos uma letra maiúscula.")
      .regex(/[a-z]/, "A senha deve conter ao menos uma letra minúscula.")
      .regex(/[0-9]/, "A senha deve conter ao menos um número."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "A confirmação de senha não coincide.",
    path: ["confirmPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type PasswordRecoveryInput = z.infer<typeof passwordRecoverySchema>;
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;
