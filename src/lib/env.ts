import { AppError } from "@/lib/errors";

export interface PublicEnv {
  appName: string;
  appUrl: string;
}

export interface NtfyEnv {
  server: string;
  topic: string;
  token?: string;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getPublicEnv(): PublicEnv {
  const appName = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "SOC Academy";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  if (!isValidHttpUrl(appUrl)) {
    throw new AppError(
      "ENV_INVALID",
      "A variável NEXT_PUBLIC_APP_URL deve ser uma URL HTTP ou HTTPS válida.",
      500,
    );
  }

  return { appName, appUrl };
}

export function getNtfyEnv(): NtfyEnv {
  const server = process.env.NTFY_SERVER?.trim();
  const topic = process.env.NTFY_TOPIC?.trim();
  const token = process.env.NTFY_TOKEN?.trim() || undefined;

  if (!server || !isValidHttpUrl(server)) {
    throw new AppError(
      "ENV_INVALID",
      "A variável NTFY_SERVER deve estar configurada com uma URL HTTP/HTTPS válida.",
      500,
    );
  }

  if (!topic || !/^[a-zA-Z0-9_-]{16,64}$/.test(topic)) {
    throw new AppError(
      "ENV_INVALID",
      "A variável NTFY_TOPIC deve conter entre 16 e 64 caracteres não previsíveis (alfanuméricos, hífen ou sublinhado).",
      500,
    );
  }

  return {
    server: server.replace(/\/+$/, ""),
    topic,
    token,
  };
}
