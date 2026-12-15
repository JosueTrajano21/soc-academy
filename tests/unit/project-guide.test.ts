import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const MARKDOWN_PATH = resolve(ROOT, "docs/PROJECT_CONTEXT.md");
const HTML_PATH = resolve(ROOT, "docs/project-guide/index.html");

const SECRET_PATTERNS = [
  /sb_secret_[A-Za-z0-9_-]+/,
  /sb_publishable_[A-Za-z0-9_-]+/,
  /eyJhbGciOi[A-Za-z0-9_-]+/,
  /ghp_[A-Za-z0-9]+/,
  /github_pat_[A-Za-z0-9_]+/,
  /sbp_[A-Za-z0-9]+/,
];

function computeNormalizedSha256(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  return createHash("sha256").update(normalized, "utf8").digest("hex");
}

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

describe("Portal de Documentação e Memória Central (PROJECT_CONTEXT.md + index.html)", () => {
  const markdown = readFileSync(MARKDOWN_PATH, "utf8");
  const html = readFileSync(HTML_PATH, "utf8");

  it("mantém docs/project-guide/index.html sincronizado com docs/PROJECT_CONTEXT.md (fonte única)", () => {
    const expectedHash = computeNormalizedSha256(markdown);
    const metaMatch = html.match(
      /<meta\s+name="soc-source-sha256"\s+content="([a-f0-9]{64})"\s*\/?>/i,
    );
    expect(metaMatch).not.toBeNull();
    expect(metaMatch?.[1]).toBe(expectedHash);
  });

  it("renderiza todos os capítulos do Markdown, incluindo auditoria P0–P3 e publicação", () => {
    const h2Headings = markdown
      .replace(/\r\n/g, "\n")
      .split("\n")
      .filter((line) => line.startsWith("## "))
      .map((line) => line.slice(3).trim());

    expect(h2Headings.length).toBeGreaterThanOrEqual(12);
    for (const heading of h2Headings) {
      expect(html).toContain(`id="${slugify(heading)}"`);
    }
    expect(markdown).toContain("O que falta para a SOC Academy ficar pronta?");
    expect(markdown).toContain("Situação Específica da Publicação");
    expect(markdown).toContain("F1.1");
    expect(markdown).toContain("SO2.1");
    expect(markdown).toContain("AP7.5");

    // Nenhum marcador Markdown literal ** não convertido no corpo principal
    const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
    expect(mainMatch?.[0] ?? "").not.toContain("**");
  });

  it("garante que 100% dos links internos (#...) e links relativos de documentos existem", () => {
    const ids = new Set<string>();
    for (const m of html.matchAll(/\bid="([^"]+)"/g)) {
      if (m[1]) ids.add(m[1]);
    }

    const brokenAnchors: string[] = [];
    const brokenRelativeFiles: string[] = [];
    const htmlDir = dirname(HTML_PATH);

    for (const m of html.matchAll(/\bhref="([^"]+)"/g)) {
      const href = m[1];
      if (!href) continue;

      if (href.startsWith("#")) {
        const targetId = href.slice(1);
        if (!ids.has(targetId)) {
          brokenAnchors.push(href);
        }
      } else if (!/^https?:\/\//i.test(href)) {
        const cleanPath = href.split("#")[0] ?? href;
        const resolvedFile = resolve(htmlDir, cleanPath);
        if (!existsSync(resolvedFile)) {
          brokenRelativeFiles.push(href);
        }
      }
    }

    expect(brokenAnchors).toEqual([]);
    expect(brokenRelativeFiles).toEqual([]);
  });

  it("possui JavaScript de pesquisa sintaticamente válido e índice baseado no DOM", () => {
    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/i);
    expect(scriptMatch).not.toBeNull();
    const scriptCode = scriptMatch?.[1] ?? "";

    expect(() => new Function(scriptCode)).not.toThrow();
    expect(scriptCode).toContain("SEARCH_INDEX");
    expect(scriptCode).toContain("runSearch");
    expect(html).toContain("SO2.1");
    expect(html).toContain("soc-academy-three.vercel.app");
  });

  it("não contém nenhum segredo, token ou chave real no Markdown nem no portal HTML", () => {
    for (const pattern of SECRET_PATTERNS) {
      expect(markdown).not.toMatch(pattern);
      expect(html).not.toMatch(pattern);
    }
  });
});
