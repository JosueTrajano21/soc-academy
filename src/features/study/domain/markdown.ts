import type { HeadingTocItem, TopicContentRecord } from "./types";

const MIN_PUBLISHED_BODY_LENGTH = 100;

/**
 * Generates deterministic, URL-safe heading anchors preserving ASCII readability
 * for PT-BR technical headings.
 */
export function slugifyHeading(text: string): string {
  const base = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[`*_~[\]()]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return base || "secao";
}

/**
 * Strips inline Markdown formatting tokens to produce clean plain text for TOC labels.
 */
export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .trim();
}

/**
 * Extracts H2 (##) and H3 (###) headings from Markdown while ignoring fenced code blocks
 * so shell/PowerShell comments inside code samples never pollute the Table of Contents.
 */
export function extractTableOfContents(markdown: string): HeadingTocItem[] {
  const items: HeadingTocItem[] = [];
  const usedIds = new Map<string, number>();
  const lines = markdown.split(/\r?\n/);

  let inFence = false;
  let fenceChar = "";

  for (const rawLine of lines) {
    const line = rawLine.trim();

    const fenceMatch = line.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1]![0]!;
      if (!inFence) {
        inFence = true;
        fenceChar = marker;
      } else if (marker === fenceChar) {
        inFence = false;
        fenceChar = "";
      }
      continue;
    }

    if (inFence) continue;

    const headingMatch = line.match(/^(#{2,3})\s+(.+?)\s*#*$/);
    if (!headingMatch) continue;

    const level = headingMatch[1]!.length as 2 | 3;
    const text = stripInlineMarkdown(headingMatch[2]!);
    if (!text) continue;

    const baseId = slugifyHeading(text);
    const seen = usedIds.get(baseId) ?? 0;
    usedIds.set(baseId, seen + 1);
    const id = seen === 0 ? baseId : `${baseId}-${seen + 1}`;

    items.push({ id, text, level });
  }

  return items;
}

/**
 * Strictly validates external resource URLs: allows only http:// and https://.
 * Blocks javascript:, data:, vbscript:, file:, etc.
 */
export function sanitizeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Validates links appearing inside Markdown content: allows safe relative anchors (#...),
 * safe internal paths (/...), and strictly http/https external URLs.
 */
export function sanitizeMarkdownHref(href: string | undefined): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("#")) {
    return trimmed;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("\\")) {
    return trimmed;
  }

  return sanitizeExternalUrl(trimmed);
}

/**
 * Authoritative rule determining whether a topic content record is genuinely published
 * and ready for study (prevents drafts, empty records, or archived versions from leaking).
 */
export function isContentPublished(
  content:
    | Pick<
        TopicContentRecord,
        "status" | "published_at" | "archived_at" | "body_markdown"
      >
    | null
    | undefined,
): boolean {
  if (!content) return false;
  return (
    content.status === "published" &&
    content.published_at !== null &&
    content.archived_at === null &&
    content.body_markdown.trim().length >= MIN_PUBLISHED_BODY_LENGTH
  );
}

/**
 * Safely normalizes JSONB string arrays stored in PostgreSQL.
 */
export function parseStringArrayJson(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/**
 * Computes a grounded reading-time estimate (180 words/minute for dense technical prose).
 * Returns null when no substantive text exists.
 */
export function estimateReadingMinutes(markdown: string): number | null {
  const words = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`|\-[\]()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length < 30) return null;
  return Math.max(5, Math.round(words.length / 180));
}
