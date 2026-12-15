import { describe, expect, it } from "vitest";
import {
  estimateReadingMinutes,
  extractTableOfContents,
  isContentPublished,
  sanitizeExternalUrl,
  sanitizeMarkdownHref,
  slugifyHeading,
} from "@/features/study/domain/markdown";

describe("Utilitários de Markdown seguro, TOC e publicação (domínio puro)", () => {
  it("gera âncoras determinísticas para títulos técnicos em PT-BR", () => {
    expect(slugifyHeading("2. Espaço de Usuário (User Mode) vs. Kernel Mode")).toBe(
      "2-espaco-de-usuario-user-mode-vs-kernel-mode",
    );
    expect(slugifyHeading("Modelo de Segurança do Linux (/proc)")).toBe(
      "modelo-de-seguranca-do-linux-proc",
    );
  });

  it("extrai índice H2/H3 ignorando comentários # dentro de blocos de código", () => {
    const md = [
      "## 1. Visão Geral",
      "Texto normal.",
      "```bash",
      "# 1. Comentario bash que NAO deve entrar no indice",
      "## Outro comentario dentro de code fence",
      "ps -efH",
      "```",
      "### Subseção Técnica",
      "## 2. Referências",
      "### Subseção Técnica",
    ].join("\n");

    const toc = extractTableOfContents(md);
    expect(toc).toEqual([
      { id: "1-visao-geral", text: "1. Visão Geral", level: 2 },
      { id: "subsecao-tecnica", text: "Subseção Técnica", level: 3 },
      { id: "2-referencias", text: "2. Referências", level: 2 },
      { id: "subsecao-tecnica-2", text: "Subseção Técnica", level: 3 },
    ]);
  });

  it("valida estritamente URLs externas e bloqueia protocolos perigosos (XSS)", () => {
    expect(sanitizeExternalUrl("https://attack.mitre.org/techniques/T1055/")).toBe(
      "https://attack.mitre.org/techniques/T1055/",
    );
    expect(sanitizeExternalUrl("http://example.com/docs")).toBe(
      "http://example.com/docs",
    );
    expect(sanitizeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeExternalUrl("vbscript:msgbox(1)")).toBeNull();

    expect(sanitizeMarkdownHref("#secao-1")).toBe("#secao-1");
    expect(sanitizeMarkdownHref("/roadmap")).toBe("/roadmap");
    expect(sanitizeMarkdownHref("//evil.example/phish")).toBeNull();
    expect(sanitizeMarkdownHref("javascript:void(0)")).toBeNull();
  });

  it("exige status published, timestamp, não-arquivado e corpo mínimo para considerar conteúdo publicado", () => {
    const validBody = "A".repeat(120);
    const now = "2026-12-15T06:00:00.000Z";

    expect(
      isContentPublished({
        status: "published",
        published_at: now,
        archived_at: null,
        body_markdown: validBody,
      }),
    ).toBe(true);

    // Rascunho nunca conta como publicado
    expect(
      isContentPublished({
        status: "draft",
        published_at: null,
        archived_at: null,
        body_markdown: validBody,
      }),
    ).toBe(false);

    // Arquivado nunca conta como publicado
    expect(
      isContentPublished({
        status: "published",
        published_at: now,
        archived_at: now,
        body_markdown: validBody,
      }),
    ).toBe(false);

    // Corpo vazio/curto não conta como publicado
    expect(
      isContentPublished({
        status: "published",
        published_at: now,
        archived_at: null,
        body_markdown: "em breve",
      }),
    ).toBe(false);
  });

  it("calcula estimativa fundamentada de leitura ou retorna null quando não há texto suficiente", () => {
    expect(estimateReadingMinutes("")).toBeNull();
    expect(estimateReadingMinutes("Texto curto.")).toBeNull();

    const longTechnicalText = Array.from({ length: 1800 }, () => "telemetria").join(
      " ",
    );
    expect(estimateReadingMinutes(longTechnicalText)).toBe(10);
  });
});
