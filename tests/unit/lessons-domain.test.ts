import { describe, expect, it } from "vitest";
import {
  computeTopicLessonProgress,
  describeLessonCompletionState,
  isLessonPublished,
  sanitizeMarkdownImageSrc,
} from "@/features/study/domain/lessons";

describe("lessons domain (progresso granular, publicação e sanitização visual)", () => {
  it("calcula progresso granular exato e identifica a próxima lição pendente", () => {
    const progress = computeTopicLessonProgress([
      { slug: "licao-2", estimated_minutes: 10, sort_order: 2, completed: false },
      { slug: "licao-1", estimated_minutes: 6, sort_order: 1, completed: true },
      { slug: "licao-3", estimated_minutes: 9, sort_order: 3, completed: false },
    ]);

    expect(progress.totalLessons).toBe(3);
    expect(progress.completedLessons).toBe(1);
    expect(progress.pendingLessons).toBe(2);
    expect(progress.progressPercent).toBe(33);
    expect(progress.totalEstimatedMinutes).toBe(25);
    expect(progress.allLessonsCompleted).toBe(false);
    expect(progress.firstLessonSlug).toBe("licao-1");
    expect(progress.nextPendingLessonSlug).toBe("licao-2");
  });

  it("distingue honestamente conclusão curricular de lições complementares pendentes", () => {
    const progress = computeTopicLessonProgress([
      { slug: "l1", estimated_minutes: 8, sort_order: 1, completed: true },
      { slug: "l2", estimated_minutes: 8, sort_order: 2, completed: true },
      { slug: "l3", estimated_minutes: 9, sort_order: 3, completed: false },
    ]);

    const state = describeLessonCompletionState(progress, true);
    expect(state.hasPendingComplementaryLessons).toBe(true);
    expect(state.label).toContain("2/3 lições");
    expect(state.label).toContain("1 complementar pendente");
    expect(state.label).not.toContain("3/3");
  });

  it("valida publicação real da lição rejeitando rascunhos, arquivados e corpos vazios", () => {
    expect(
      isLessonPublished({
        status: "published",
        published_at: "2026-12-17T03:00:00Z",
        archived_at: null,
        body_markdown:
          "Texto técnico completo com profundidade didática suficiente para estudo em cibersegurança.",
      }),
    ).toBe(true);

    expect(
      isLessonPublished({
        status: "draft",
        published_at: null,
        archived_at: null,
        body_markdown:
          "Rascunho longo o suficiente mas não publicado ainda no catálogo oficial.",
      }),
    ).toBe(false);

    expect(
      isLessonPublished({
        status: "published",
        published_at: "2026-12-17T03:00:00Z",
        archived_at: "2026-12-17T04:00:00Z",
        body_markdown: "Lição arquivada que não deve aparecer como ativa para leitura.",
      }),
    ).toBe(false);
  });

  it("sanitiza fontes de imagem Markdown permitindo somente /images/... local ou https://", () => {
    expect(sanitizeMarkdownImageSrc("/images/lessons/motherboard-real.jpg")).toBe(
      "/images/lessons/motherboard-real.jpg",
    );
    expect(sanitizeMarkdownImageSrc("/images/diagrams/f11-layers-soc.svg")).toBe(
      "/images/diagrams/f11-layers-soc.svg",
    );
    expect(sanitizeMarkdownImageSrc("https://upload.wikimedia.org/sample.jpg")).toBe(
      "https://upload.wikimedia.org/sample.jpg",
    );

    expect(sanitizeMarkdownImageSrc("javascript:alert(1)")).toBeNull();
    expect(
      sanitizeMarkdownImageSrc("data:image/svg+xml,<svg onload=alert(1)>"),
    ).toBeNull();
    expect(sanitizeMarkdownImageSrc("http://insecure.example.com/a.jpg")).toBeNull();
    expect(sanitizeMarkdownImageSrc("/images/../../etc/passwd")).toBeNull();
    expect(sanitizeMarkdownImageSrc("//evil.example.com/img.png")).toBeNull();
  });
});
