import { describe, expect, it } from "vitest";
import { AppError, toSafeErrorResponse } from "@/lib/errors";

describe("AppError and toSafeErrorResponse", () => {
  it("expõe mensagem controlada apenas quando exposeMessage é true", () => {
    const error = new AppError(
      "VALIDATION_ERROR",
      "O título do roadmap é obrigatório.",
      400,
      true,
    );

    const response = toSafeErrorResponse(error);
    expect(response).toEqual({
      statusCode: 400,
      payload: {
        error: {
          code: "VALIDATION_ERROR",
          message: "O título do roadmap é obrigatório.",
        },
      },
    });
  });

  it("oculta detalhes internos quando exposeMessage é false", () => {
    const error = new AppError(
      "ENV_INVALID",
      "SQLSTATE 42501 / detalhe interno sensível",
      500,
      false,
    );

    const response = toSafeErrorResponse(error);
    expect(response.statusCode).toBe(500);
    expect(response.payload.error.code).toBe("ENV_INVALID");
    expect(response.payload.error.message).not.toContain("SQLSTATE");
  });

  it("nunca expõe stack trace ou mensagem de erros genéricos desconhecidos", () => {
    const response = toSafeErrorResponse(new Error("Internal DB connection failed"));
    expect(response).toEqual({
      statusCode: 500,
      payload: {
        error: {
          code: "INTERNAL_ERROR",
          message: "Erro interno inesperado. Tente novamente mais tarde.",
        },
      },
    });
  });
});
