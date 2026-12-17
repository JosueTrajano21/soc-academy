import {
  RESOURCE_CATEGORY_META,
  MATERIAL_TYPE_LABELS,
} from "@/features/study/domain/types";
import { sanitizeExternalUrl } from "@/features/study/domain/markdown";
import type {
  GlobalSearchCategory,
  GlobalSearchCorpus,
  GlobalSearchResponse,
  GlobalSearchResultItem,
} from "./types";

const MAX_QUERY_LENGTH = 120;
const DEFAULT_LIMIT = 24;
const ALLOWED_CATEGORIES = new Set<GlobalSearchCategory>([
  "all",
  "topic",
  "content",
  "resource",
  "course_track",
  "navigation",
]);

const TOPIC_STATUS_LABELS: Record<string, string> = {
  locked: "Bloqueado",
  available: "Disponível",
  in_progress: "Em andamento",
  awaiting_assessment: "Aguardando avaliação",
  completed: "Concluído",
};

const ROADMAP_STATUS_LABELS: Record<string, string> = {
  active: "Ativa",
  planned: "Planejada",
  paused: "Pausada",
  archived: "Arquivada",
};

export function sanitizeSearchQuery(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH);
}

export function parseSearchCategory(
  raw: string | null | undefined,
): GlobalSearchCategory {
  if (!raw) return "all";
  const normalized = raw.trim().toLowerCase() as GlobalSearchCategory;
  return ALLOWED_CATEGORIES.has(normalized) ? normalized : "all";
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function stripMarkdownForSearch(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, (block) =>
      block
        .replace(/^```[^\n]*\n?/, " ")
        .replace(/```$/, " ")
        .replace(/\s+/g, " "),
    )
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s*(\[![A-Z]+\])?\s*/gm, "")
    .replace(/[*_`~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(query: string): string[] {
  return normalizeSearchText(query)
    .split(" ")
    .filter((token) => token.length > 0);
}

function scoreField(
  normalizedField: string,
  normalizedQuery: string,
  tokens: string[],
  weight: number,
): number {
  if (!normalizedField) return 0;
  if (normalizedField === normalizedQuery) return weight * 3;
  if (normalizedField.startsWith(normalizedQuery)) return weight * 2.2;
  if (normalizedField.includes(normalizedQuery)) return weight * 1.6;

  let matched = 0;
  for (const token of tokens) {
    if (normalizedField.includes(token)) {
      matched += 1;
    }
  }

  if (matched === 0) return 0;
  return matched === tokens.length ? weight * 1.2 : 0;
}

function matchesAllTokens(combinedNormalized: string, tokens: string[]): boolean {
  for (const token of tokens) {
    if (!combinedNormalized.includes(token)) {
      return false;
    }
  }
  return true;
}

export function extractContextualSnippet(
  rawText: string,
  query: string,
  maxLength = 155,
): string | undefined {
  const plain = stripMarkdownForSearch(rawText);
  if (!plain) return undefined;

  const normalizedQuery = normalizeSearchText(query);
  const tokens = tokenize(query);
  if (tokens.length === 0) {
    return plain.length <= maxLength
      ? plain
      : `${plain.slice(0, maxLength).trimEnd()}...`;
  }

  // Find earliest token match position on normalized text with 1:1 approximate mapping
  // using character-by-character index projection so Portuguese accents stay intact.
  const indexMap: number[] = [];
  let normalizedPlain = "";
  for (let i = 0; i < plain.length; i += 1) {
    const ch = plain[i]!;
    const stripped = ch
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    for (let j = 0; j < stripped.length; j += 1) {
      normalizedPlain += stripped[j];
      indexMap.push(i);
    }
  }

  let matchNormIdx = normalizedPlain.indexOf(normalizedQuery);
  if (matchNormIdx === -1) {
    for (const token of tokens) {
      const idx = normalizedPlain.indexOf(token);
      if (idx !== -1 && (matchNormIdx === -1 || idx < matchNormIdx)) {
        matchNormIdx = idx;
      }
    }
  }

  if (matchNormIdx === -1) return undefined;

  const originalMatchIdx = indexMap[matchNormIdx] ?? 0;
  const start = Math.max(0, originalMatchIdx - 48);
  const end = Math.min(plain.length, start + maxLength);
  let excerpt = plain.slice(start, end).trim();

  if (start > 0) {
    const firstSpace = excerpt.indexOf(" ");
    if (firstSpace > 0 && firstSpace < 20) {
      excerpt = excerpt.slice(firstSpace + 1);
    }
    excerpt = `...${excerpt}`;
  }
  if (end < plain.length) {
    const lastSpace = excerpt.lastIndexOf(" ");
    if (lastSpace > excerpt.length - 20 && lastSpace > 20) {
      excerpt = excerpt.slice(0, lastSpace);
    }
    excerpt = `${excerpt}...`;
  }

  return excerpt;
}

function buildQuickAccessItems(corpus: GlobalSearchCorpus): GlobalSearchResultItem[] {
  const items: GlobalSearchResultItem[] = [];

  // 1. Published contents ready to study right away
  for (const content of corpus.contents.slice(0, 6)) {
    items.push({
      id: `content-${content.id}`,
      kind: "content",
      category: "content",
      groupLabel: "Conteúdos Publicados",
      title: `${content.topicCode} — ${content.topicTitle}`,
      subtitle: content.summary,
      href: `/estudos/${encodeURIComponent(content.topicSlug)}?roadmap=${encodeURIComponent(content.roadmapSlug)}`,
      external: false,
      code: content.topicCode,
      badge: content.estimatedReadMinutes
        ? `Publicado · ~${content.estimatedReadMinutes} min`
        : "Publicado",
      badgeVariant: "success",
      meta: `${content.moduleCode} · ${content.moduleTitle}`,
      score: 100,
    });
  }

  // 2. Active & planned tracks / stages
  for (const track of corpus.tracks.slice(0, 3)) {
    items.push({
      id: `track-${track.id}`,
      kind: "track",
      category: "course_track",
      groupLabel: "Cursos e Trilhas",
      title: track.title,
      subtitle: track.description || "Trilha estruturada de formação SOC Academy.",
      href:
        track.status === "active"
          ? `/roadmap?slug=${encodeURIComponent(track.slug)}`
          : "/trilhas",
      external: false,
      badge: ROADMAP_STATUS_LABELS[track.status] ?? track.status,
      badgeVariant: track.status === "active" ? "accent" : "muted",
      meta:
        track.topicsCount > 0
          ? `${track.modulesCount} etapas · ${track.topicsCount} tópicos`
          : "Planejada",
      score: 80,
    });
  }

  // 3. Key platform navigation routes
  for (const nav of corpus.navigation) {
    items.push({
      id: `nav-${nav.id}`,
      kind: "navigation",
      category: "navigation",
      groupLabel: "Navegação",
      title: nav.label,
      subtitle: nav.description,
      href: nav.href,
      external: false,
      badge: nav.availability === "upcoming" ? nav.targetPhase : "Disponível",
      badgeVariant: nav.availability === "active" ? "accent" : "muted",
      score: 60,
    });
  }

  // 4. First available/in-progress roadmap topics
  for (const topic of corpus.topics.slice(0, 5)) {
    items.push({
      id: `topic-${topic.id}`,
      kind: "topic",
      category: "topic",
      groupLabel: "Tópicos do Roadmap",
      title: `${topic.code} — ${topic.title}`,
      subtitle: topic.objective || topic.description,
      href: topic.isPublished
        ? `/estudos/${encodeURIComponent(topic.slug)}?roadmap=${encodeURIComponent(topic.roadmapSlug)}`
        : `/roadmap?slug=${encodeURIComponent(topic.roadmapSlug)}&topic=${encodeURIComponent(topic.slug)}`,
      external: false,
      code: topic.code,
      badge: TOPIC_STATUS_LABELS[topic.status] ?? topic.status,
      badgeVariant:
        topic.status === "completed"
          ? "success"
          : topic.status === "in_progress" || topic.status === "available"
            ? "accent"
            : "muted",
      meta: `${topic.moduleCode} · ${topic.isPublished ? "Conteúdo publicado" : "Em preparação"}`,
      score: 70,
    });
  }

  // 5. Top official library resources
  for (const resource of corpus.resources.slice(0, 5)) {
    const safeUrl = sanitizeExternalUrl(resource.url);
    if (!safeUrl) continue;
    items.push({
      id: `resource-${resource.id}`,
      kind: "resource",
      category: "resource",
      groupLabel: "Biblioteca",
      title: resource.title,
      subtitle: resource.description || resource.institution,
      href: safeUrl,
      external: true,
      badge: resource.institution || RESOURCE_CATEGORY_META[resource.category].label,
      badgeVariant: resource.isOfficial ? "accent" : "default",
      meta: [
        MATERIAL_TYPE_LABELS[resource.materialType],
        resource.linkedTopicCodes.length > 0
          ? `Tópicos: ${resource.linkedTopicCodes.join(", ")}`
          : null,
      ]
        .filter(Boolean)
        .join(" · "),
      score: 50,
    });
  }

  return items;
}

export function executeGlobalSearch(
  corpus: GlobalSearchCorpus,
  rawQuery: string,
  rawCategory: GlobalSearchCategory = "all",
  limit = DEFAULT_LIMIT,
): GlobalSearchResponse {
  const query = sanitizeSearchQuery(rawQuery);
  const category = parseSearchCategory(rawCategory);
  const normalizedQuery = normalizeSearchText(query);
  const tokens = tokenize(query);

  let matched: GlobalSearchResultItem[] = [];

  if (tokens.length === 0) {
    matched = buildQuickAccessItems(corpus);
  } else {
    // 1. Roadmap topics
    for (const topic of corpus.topics) {
      const nCode = normalizeSearchText(topic.code);
      const nTitle = normalizeSearchText(topic.title);
      const nDesc = normalizeSearchText(topic.description);
      const nObj = normalizeSearchText(topic.objective);
      const nMod = normalizeSearchText(`${topic.moduleCode} ${topic.moduleTitle}`);
      const combined = `${nCode} ${nTitle} ${nDesc} ${nObj} ${nMod}`;

      if (!matchesAllTokens(combined, tokens)) continue;

      const score =
        scoreField(nCode, normalizedQuery, tokens, 120) +
        scoreField(nTitle, normalizedQuery, tokens, 80) +
        scoreField(nObj, normalizedQuery, tokens, 35) +
        scoreField(nDesc, normalizedQuery, tokens, 30) +
        scoreField(nMod, normalizedQuery, tokens, 20) +
        (topic.isPublished ? 12 : 0);

      matched.push({
        id: `topic-${topic.id}`,
        kind: "topic",
        category: "topic",
        groupLabel: "Tópicos do Roadmap",
        title: `${topic.code} — ${topic.title}`,
        subtitle: topic.objective || topic.description,
        href: topic.isPublished
          ? `/estudos/${encodeURIComponent(topic.slug)}?roadmap=${encodeURIComponent(topic.roadmapSlug)}`
          : `/roadmap?slug=${encodeURIComponent(topic.roadmapSlug)}&topic=${encodeURIComponent(topic.slug)}`,
        external: false,
        code: topic.code,
        badge: topic.isPublished
          ? "Publicado"
          : (TOPIC_STATUS_LABELS[topic.status] ?? topic.status),
        badgeVariant: topic.isPublished
          ? "success"
          : topic.status === "available" || topic.status === "in_progress"
            ? "accent"
            : "muted",
        meta: `${topic.moduleCode} · ${topic.moduleTitle}`,
        score: score || 10,
      });
    }

    // 2. Published study contents (deep full-text match with contextual snippet)
    for (const content of corpus.contents) {
      const nCode = normalizeSearchText(content.topicCode);
      const nTitle = normalizeSearchText(content.topicTitle);
      const nSummary = normalizeSearchText(content.summary);
      const nObjectives = normalizeSearchText(content.learningObjectives.join(" "));
      const nTakeaways = normalizeSearchText(content.keyTakeaways.join(" "));
      const plainBody = stripMarkdownForSearch(content.bodyMarkdown);
      const nBody = normalizeSearchText(plainBody);
      const combined = `${nCode} ${nTitle} ${nSummary} ${nObjectives} ${nTakeaways} ${nBody}`;

      if (!matchesAllTokens(combined, tokens)) continue;

      const score =
        scoreField(nCode, normalizedQuery, tokens, 110) +
        scoreField(nTitle, normalizedQuery, tokens, 75) +
        scoreField(nSummary, normalizedQuery, tokens, 45) +
        scoreField(nObjectives, normalizedQuery, tokens, 35) +
        scoreField(nTakeaways, normalizedQuery, tokens, 35) +
        scoreField(nBody, normalizedQuery, tokens, 28);

      const snippet =
        extractContextualSnippet(content.bodyMarkdown, query) ??
        extractContextualSnippet(content.summary, query);

      matched.push({
        id: `content-${content.id}`,
        kind: "content",
        category: "content",
        groupLabel: "Conteúdos Publicados",
        title: `${content.topicCode} — ${content.topicTitle}`,
        subtitle: content.summary,
        snippet,
        href: `/estudos/${encodeURIComponent(content.topicSlug)}?roadmap=${encodeURIComponent(content.roadmapSlug)}`,
        external: false,
        code: content.topicCode,
        badge: content.estimatedReadMinutes
          ? `v${content.version} · ~${content.estimatedReadMinutes} min`
          : `Publicado · v${content.version}`,
        badgeVariant: "success",
        meta: `${content.moduleCode} · ${content.moduleTitle}`,
        score: score || 15,
      });
    }

    // 2b. Published modular lessons (deep match linking directly to the individual lesson)
    for (const lesson of corpus.lessons ?? []) {
      const nCode = normalizeSearchText(lesson.topicCode);
      const nTitle = normalizeSearchText(lesson.title);
      const nSummary = normalizeSearchText(lesson.summary);
      const nObjective = normalizeSearchText(lesson.objective);
      const nTakeaways = normalizeSearchText(lesson.keyTakeaways.join(" "));
      const plainBody = stripMarkdownForSearch(lesson.bodyMarkdown);
      const nBody = normalizeSearchText(plainBody);
      const combined = `${nCode} ${nTitle} ${nSummary} ${nObjective} ${nTakeaways} ${nBody}`;

      if (!matchesAllTokens(combined, tokens)) continue;

      const score =
        scoreField(nTitle, normalizedQuery, tokens, 95) +
        scoreField(nCode, normalizedQuery, tokens, 70) +
        scoreField(nSummary, normalizedQuery, tokens, 48) +
        scoreField(nObjective, normalizedQuery, tokens, 40) +
        scoreField(nTakeaways, normalizedQuery, tokens, 36) +
        scoreField(nBody, normalizedQuery, tokens, 30);

      const snippet =
        extractContextualSnippet(lesson.bodyMarkdown, query) ??
        extractContextualSnippet(lesson.summary || lesson.objective, query);

      matched.push({
        id: `lesson-${lesson.id}`,
        kind: "lesson",
        category: "content",
        groupLabel: "Lições Publicadas",
        title: `${lesson.topicCode} · Lição ${lesson.sortOrder} — ${lesson.title}`,
        subtitle: lesson.summary || lesson.objective,
        snippet,
        href: `/estudos/${encodeURIComponent(lesson.topicSlug)}/${encodeURIComponent(lesson.slug)}?roadmap=${encodeURIComponent(lesson.roadmapSlug)}`,
        external: false,
        code: `${lesson.topicCode}.${lesson.sortOrder}`,
        badge: lesson.estimatedMinutes
          ? `Lição ${lesson.sortOrder} · ~${lesson.estimatedMinutes} min`
          : `Lição ${lesson.sortOrder}`,
        badgeVariant: "accent",
        meta: `${lesson.moduleCode} · ${lesson.topicTitle}`,
        score: score || 18,
      });
    }

    // 2c. Published assessments (provas)
    for (const assessment of corpus.assessments ?? []) {
      const nCode = normalizeSearchText(assessment.topicCode);
      const nTitle = normalizeSearchText(assessment.title);
      const nDesc = normalizeSearchText(assessment.description);
      const combined = `${nCode} ${nTitle} ${nDesc} avaliacao prova`;
      if (!matchesAllTokens(combined, tokens)) continue;

      const score =
        scoreField(nTitle, normalizedQuery, tokens, 88) +
        scoreField(nCode, normalizedQuery, tokens, 65) +
        scoreField(nDesc, normalizedQuery, tokens, 36);

      matched.push({
        id: `assessment-${assessment.id}`,
        kind: "assessment",
        category: "course_track",
        groupLabel: "Avaliações e Laboratórios",
        title: assessment.title,
        subtitle: assessment.description,
        href: `/avaliacoes/provas/${encodeURIComponent(assessment.slug)}?roadmap=${encodeURIComponent(assessment.roadmapSlug)}`,
        external: false,
        code: assessment.topicCode,
        badge: `Prova · mín. ${assessment.passingScorePercent}%`,
        badgeVariant: "accent",
        meta: `${assessment.moduleCode} · ${assessment.topicCode}`,
        score: score || 16,
      });
    }

    // 2d. Published practical labs (atividades)
    for (const activity of corpus.activities ?? []) {
      const nCode = normalizeSearchText(activity.topicCode);
      const nTitle = normalizeSearchText(activity.title);
      const nDesc = normalizeSearchText(activity.description);
      const combined = `${nCode} ${nTitle} ${nDesc} laboratorio atividade pratica lab`;
      if (!matchesAllTokens(combined, tokens)) continue;

      const score =
        scoreField(nTitle, normalizedQuery, tokens, 88) +
        scoreField(nCode, normalizedQuery, tokens, 65) +
        scoreField(nDesc, normalizedQuery, tokens, 36);

      matched.push({
        id: `activity-${activity.id}`,
        kind: "activity",
        category: "course_track",
        groupLabel: "Avaliações e Laboratórios",
        title: activity.title,
        subtitle: activity.description,
        href: `/avaliacoes/laboratorios/${encodeURIComponent(activity.slug)}?roadmap=${encodeURIComponent(activity.roadmapSlug)}`,
        external: false,
        code: activity.topicCode,
        badge: "Laboratório Prático",
        badgeVariant: "success",
        meta: `${activity.moduleCode} · ${activity.topicCode}`,
        score: score || 16,
      });
    }

    // 3. Library resources
    for (const resource of corpus.resources) {
      const safeUrl = sanitizeExternalUrl(resource.url);
      if (!safeUrl) continue;

      const nTitle = normalizeSearchText(resource.title);
      const nDesc = normalizeSearchText(resource.description);
      const nInst = normalizeSearchText(resource.institution);
      const nCat = normalizeSearchText(RESOURCE_CATEGORY_META[resource.category].label);
      const nTopics = normalizeSearchText(resource.linkedTopicCodes.join(" "));
      const combined = `${nTitle} ${nDesc} ${nInst} ${nCat} ${nTopics}`;

      if (!matchesAllTokens(combined, tokens)) continue;

      const score =
        scoreField(nTitle, normalizedQuery, tokens, 75) +
        scoreField(nInst, normalizedQuery, tokens, 45) +
        scoreField(nDesc, normalizedQuery, tokens, 32) +
        scoreField(nCat, normalizedQuery, tokens, 25) +
        scoreField(nTopics, normalizedQuery, tokens, 30) +
        (resource.isOfficial ? 6 : 0);

      matched.push({
        id: `resource-${resource.id}`,
        kind: "resource",
        category: "resource",
        groupLabel: "Biblioteca",
        title: resource.title,
        subtitle: resource.description || resource.institution,
        href: safeUrl,
        external: true,
        badge: resource.institution || RESOURCE_CATEGORY_META[resource.category].label,
        badgeVariant: resource.isOfficial ? "accent" : "default",
        meta: [
          MATERIAL_TYPE_LABELS[resource.materialType],
          resource.linkedTopicCodes.length > 0
            ? `Tópicos: ${resource.linkedTopicCodes.join(", ")}`
            : null,
        ]
          .filter(Boolean)
          .join(" · "),
        score: score || 10,
      });
    }

    // 4. Stages / Courses modules
    for (const stage of corpus.stages) {
      const nCode = normalizeSearchText(stage.code);
      const nTitle = normalizeSearchText(stage.title);
      const nDesc = normalizeSearchText(stage.description);
      const nFocus = normalizeSearchText(stage.practicalFocus);
      const combined = `${nCode} ${nTitle} ${nDesc} ${nFocus}`;

      if (!matchesAllTokens(combined, tokens)) continue;

      const score =
        scoreField(nCode, normalizedQuery, tokens, 100) +
        scoreField(nTitle, normalizedQuery, tokens, 70) +
        scoreField(nDesc, normalizedQuery, tokens, 30) +
        scoreField(nFocus, normalizedQuery, tokens, 22);

      matched.push({
        id: `stage-${stage.id}`,
        kind: "stage",
        category: "course_track",
        groupLabel: "Cursos e Trilhas",
        title: `${stage.code} — ${stage.title}`,
        subtitle: stage.description || stage.practicalFocus,
        href: `/cursos`,
        external: false,
        code: stage.code,
        badge:
          stage.publishedTopicsCount > 0
            ? `${stage.publishedTopicsCount}/${stage.topicsCount} publicados`
            : `${stage.topicsCount} tópicos`,
        badgeVariant: stage.publishedTopicsCount > 0 ? "success" : "muted",
        meta: "Etapa do currículo oficial",
        score: score || 10,
      });
    }

    // 5. Roadmaps / Tracks
    for (const track of corpus.tracks) {
      const nTitle = normalizeSearchText(track.title);
      const nDesc = normalizeSearchText(track.description);
      const nStatus = normalizeSearchText(
        ROADMAP_STATUS_LABELS[track.status] ?? track.status,
      );
      const combined = `${nTitle} ${nDesc} ${nStatus} trilha roadmap`;

      if (!matchesAllTokens(combined, tokens)) continue;

      const score =
        scoreField(nTitle, normalizedQuery, tokens, 75) +
        scoreField(nDesc, normalizedQuery, tokens, 32) +
        (track.isPrimary ? 10 : 0);

      matched.push({
        id: `track-${track.id}`,
        kind: "track",
        category: "course_track",
        groupLabel: "Cursos e Trilhas",
        title: track.title,
        subtitle: track.description || "Trilha de formação SOC Academy.",
        href:
          track.status === "active"
            ? `/roadmap?slug=${encodeURIComponent(track.slug)}`
            : "/trilhas",
        external: false,
        badge: ROADMAP_STATUS_LABELS[track.status] ?? track.status,
        badgeVariant: track.status === "active" ? "accent" : "muted",
        meta:
          track.topicsCount > 0
            ? `${track.modulesCount} etapas · ${track.topicsCount} tópicos`
            : "Trilha planejada",
        score: score || 10,
      });
    }

    // 6. Navigation modules
    for (const nav of corpus.navigation) {
      const nLabel = normalizeSearchText(nav.label);
      const nDesc = normalizeSearchText(nav.description);
      const combined = `${nLabel} ${nDesc}`;

      if (!matchesAllTokens(combined, tokens)) continue;

      const score =
        scoreField(nLabel, normalizedQuery, tokens, 70) +
        scoreField(nDesc, normalizedQuery, tokens, 28);

      matched.push({
        id: `nav-${nav.id}`,
        kind: "navigation",
        category: "navigation",
        groupLabel: "Navegação",
        title: nav.label,
        subtitle: nav.description,
        href: nav.href,
        external: false,
        badge: nav.availability === "upcoming" ? nav.targetPhase : "Disponível",
        badgeVariant: nav.availability === "active" ? "accent" : "muted",
        score: score || 8,
      });
    }
  }

  // Sort by descending relevance score, then stable title order
  matched.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.title.localeCompare(b.title, "pt-BR");
  });

  const counts: Record<GlobalSearchCategory, number> = {
    all: matched.length,
    topic: 0,
    content: 0,
    resource: 0,
    course_track: 0,
    navigation: 0,
  };

  for (const item of matched) {
    counts[item.category] += 1;
  }

  const filtered =
    category === "all" ? matched : matched.filter((item) => item.category === category);

  const boundedLimit = Math.max(1, Math.min(limit, 50));

  return {
    query,
    category,
    total: filtered.length,
    counts,
    results: filtered.slice(0, boundedLimit),
  };
}
