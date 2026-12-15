#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const VALID_PRIORITIES = new Set(["min", "low", "default", "high", "urgent"]);

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const sepIndex = line.indexOf("=");
    if (sepIndex === -1) continue;
    const key = line.slice(0, sepIndex).trim();
    let value = line.slice(sepIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function parseArgs(argv) {
  const args = {
    title: "SOC Academy - Atualizacao",
    message: "",
    file: "",
    priority: "default",
    tags: "",
    dryRun: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--title" && argv[i + 1]) {
      args.title = argv[++i];
    } else if (arg === "--message" && argv[i + 1]) {
      args.message = argv[++i];
    } else if (arg === "--file" && argv[i + 1]) {
      args.file = argv[++i];
    } else if (arg === "--priority" && argv[i + 1]) {
      args.priority = argv[++i];
    } else if (arg === "--tags" && argv[i + 1]) {
      args.tags = argv[++i];
    } else if (arg === "--dry-run") {
      args.dryRun = true;
    }
  }

  return args;
}

function sanitizeHeaderAscii(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, "-")
    .trim();
}

function maskTopic(topic) {
  if (topic.length <= 8) return "***";
  return `[redacted:${topic.length}chars]`;
}

function validateConfig() {
  const server = (process.env.NTFY_SERVER || "").trim().replace(/\/+$/, "");
  const topic = (process.env.NTFY_TOPIC || "").trim();
  const token = (process.env.NTFY_TOKEN || "").trim();

  if (!server) {
    throw new Error("Variável NTFY_SERVER não configurada.");
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(server);
  } catch {
    throw new Error("Variável NTFY_SERVER contém uma URL inválida.");
  }

  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    throw new Error("NTFY_SERVER deve utilizar protocolo http:// ou https://.");
  }

  if (!topic || !/^[a-zA-Z0-9_-]{16,64}$/.test(topic)) {
    throw new Error(
      "Variável NTFY_TOPIC ausente ou fraca (exige 16 a 64 caracteres aleatórios: letras, números, hífen ou sublinhado).",
    );
  }

  return { server, topic, token };
}

async function main() {
  loadEnvFile(resolve(process.cwd(), ".env.local"));

  const args = parseArgs(process.argv.slice(2));
  const { server, topic, token } = validateConfig();

  if (!VALID_PRIORITIES.has(args.priority)) {
    throw new Error(
      `Prioridade inválida "${args.priority}". Use: min, low, default, high ou urgent.`,
    );
  }

  let body = args.message;
  if (args.file) {
    body = readFileSync(resolve(process.cwd(), args.file), "utf8");
  }

  body = body.replace(/\\n/g, "\n").trim();
  if (!body) {
    throw new Error("Informe o conteúdo da notificação via --message ou --file.");
  }

  if (body.includes(topic) || args.title.includes(topic)) {
    throw new Error(
      "Bloqueado por segurança: o corpo ou título da notificação não pode expor o nome do tópico NTFY.",
    );
  }

  if (token && (body.includes(token) || args.title.includes(token))) {
    throw new Error(
      "Bloqueado por segurança: o corpo ou título da notificação não pode expor o token NTFY.",
    );
  }

  const endpoint = `${server}/${topic}`;
  const safeTitle = sanitizeHeaderAscii(args.title) || "SOC Academy - Atualizacao";
  const headers = {
    "Content-Type": "text/plain; charset=utf-8",
    Title: safeTitle,
    Priority: args.priority,
  };

  if (args.tags) {
    headers.Tags = sanitizeHeaderAscii(args.tags);
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (args.dryRun) {
    console.log(
      JSON.stringify(
        {
          dryRun: true,
          server,
          topic: maskTopic(topic),
          title: safeTitle,
          priority: args.priority,
          authenticated: Boolean(token),
          bodyLength: body.length,
        },
        null,
        2,
      ),
    );
    return;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body,
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(
      `Falha ao publicar no ntfy: HTTP ${response.status} ${response.statusText}`,
    );
  }

  let messageId = "unknown";
  try {
    const data = await response.json();
    if (data && typeof data.id === "string") {
      messageId = data.id;
    }
  } catch {
    // Algumas configurações de proxy podem retornar texto simples
  }

  console.log(
    JSON.stringify({
      ok: true,
      status: response.status,
      server,
      topic: maskTopic(topic),
      messageId,
    }),
  );
}

main().catch((error) => {
  console.error(
    `[notify-ntfy] ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
