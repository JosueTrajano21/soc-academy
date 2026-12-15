export type AppErrorCode =
  | "ENV_INVALID"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  public readonly code: AppErrorCode;
  public readonly statusCode: number;
  public readonly exposeMessage: boolean;

  constructor(
    code: AppErrorCode,
    message: string,
    statusCode = 500,
    exposeMessage = false,
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.exposeMessage = exposeMessage;
  }
}

export interface SafeErrorPayload {
  error: {
    code: AppErrorCode;
    message: string;
  };
}

export function toSafeErrorResponse(error: unknown): {
  statusCode: number;
  payload: SafeErrorPayload;
} {
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      payload: {
        error: {
          code: error.code,
          message: error.exposeMessage
            ? error.message
            : "Não foi possível processar a solicitação.",
        },
      },
    };
  }

  return {
    statusCode: 500,
    payload: {
      error: {
        code: "INTERNAL_ERROR",
        message: "Erro interno inesperado. Tente novamente mais tarde.",
      },
    },
  };
}
