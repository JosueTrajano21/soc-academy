import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SCRIPT_PATH = resolve(process.cwd(), "scripts/notify-ntfy.mjs");
const TEST_TOPIC = "soc-academy-test-9f8e7d6c5b4a3210fedcba";

function runNotify(args: string[], envOverrides: Record<string, string>) {
  return spawnSync(process.execPath, [SCRIPT_PATH, ...args], {
    encoding: "utf8",
    env: {
      NODE_ENV: "test",
      PATH: process.env.PATH ?? "",
      NTFY_SERVER: "https://ntfy.sh",
      NTFY_TOPIC: TEST_TOPIC,
      ...envOverrides,
    },
  });
}

describe("scripts/notify-ntfy.mjs", () => {
  it("executa dry-run mascarando o tópico e sanitizando título para ASCII", () => {
    const result = runNotify(
      ["--dry-run", "--title", "SOC Academy — Atualização", "--message", "Resumo ok"],
      {},
    );

    expect(result.status).toBe(0);
    expect(result.stdout).not.toContain(TEST_TOPIC);

    const parsed = JSON.parse(result.stdout) as {
      dryRun: boolean;
      server: string;
      topic: string;
      title: string;
      authenticated: boolean;
    };

    expect(parsed.dryRun).toBe(true);
    expect(parsed.server).toBe("https://ntfy.sh");
    expect(parsed.topic).toBe(`[redacted:${TEST_TOPIC.length}chars]`);
    expect(parsed.title).toBe("SOC Academy - Atualizacao");
    expect(parsed.authenticated).toBe(false);
  });

  it("bloqueia o envio se o corpo contiver o nome do tópico", () => {
    const result = runNotify(
      ["--dry-run", "--title", "Teste", "--message", `Vazamento ${TEST_TOPIC}`],
      {},
    );

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("Bloqueado por segurança");
  });

  it("bloqueia o envio se o corpo contiver o token NTFY_TOKEN", () => {
    const fakeToken = "tk_super_secret_value_12345";
    const result = runNotify(
      ["--dry-run", "--title", "Teste", "--message", `Token ${fakeToken}`],
      { NTFY_TOKEN: fakeToken },
    );

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("Bloqueado por segurança");
  });

  it("rejeita tópicos curtos/previsíveis (< 16 chars) e prioridades inválidas", () => {
    const weakTopic = runNotify(
      ["--dry-run", "--title", "Teste", "--message", "Corpo"],
      { NTFY_TOPIC: "curto123" },
    );
    expect(weakTopic.status).not.toBe(0);

    const invalidPriority = runNotify(
      ["--dry-run", "--priority", "critical", "--message", "Corpo"],
      {},
    );
    expect(invalidPriority.status).not.toBe(0);
  });
});
