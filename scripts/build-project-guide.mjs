#!/usr/bin/env node
/**
 * Generates docs/project-guide/index.html directly from docs/PROJECT_CONTEXT.md
 * (single source of truth) with zero external dependencies and full offline support.
 */

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const SOURCE_PATH = resolve(ROOT, "docs/PROJECT_CONTEXT.md");
const OUTPUT_PATH = resolve(ROOT, "docs/project-guide/index.html");

export function normalizeNewlines(text) {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

export function computeSourceHash(markdown) {
  return createHash("sha256").update(normalizeNewlines(markdown), "utf8").digest("hex");
}

export function slugifyHeading(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function rewriteHref(rawHref) {
  const href = rawHref.trim();
  if (/^(https?:\/\/|#)/i.test(href)) {
    return href;
  }
  if (href === "./project-guide/index.html") {
    return "#top";
  }
  if (href.startsWith("../")) {
    return `../${href}`;
  }
  if (href.startsWith("./")) {
    return `../${href.slice(2)}`;
  }
  return "#";
}

function stripMarkdownPlain(text) {
  return text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function renderInline(raw) {
  // Replace inline code spans with placeholders so **bold with `code`** and *italic `code`* parse cleanly
  const codeTokens = [];
  const withPlaceholders = raw.replace(/`([^`]+)`/g, (_m, code) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${escapeHtml(code)}</code>`);
    return `@@CODE_TOKEN_${idx}@@`;
  });

  // Parse links [label](href)
  let out = "";
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  let lastIndex = 0;
  let match;
  while ((match = linkRegex.exec(withPlaceholders)) !== null) {
    out += formatEmphasis(escapeHtml(withPlaceholders.slice(lastIndex, match.index)));
    const label = formatEmphasis(escapeHtml(match[1]));
    const safeHref = rewriteHref(match[2]);
    const isExternal = /^https?:\/\//i.test(safeHref);
    const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
    out += `<a href="${escapeHtml(safeHref)}"${attrs}>${label}</a>`;
    lastIndex = match.index + match[0].length;
  }
  out += formatEmphasis(escapeHtml(withPlaceholders.slice(lastIndex)));

  // Linkify bare https:// URLs outside anchor tags
  out = out.replace(
    /(^|[\s(])(https:\/\/[^\s<)]+)/g,
    (_m, prefix, url) =>
      `${prefix}<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`,
  );

  // Restore inline <code> placeholders
  return out.replace(
    /@@CODE_TOKEN_(\d+)@@/g,
    (_m, idx) => codeTokens[Number(idx)] ?? "",
  );
}

function formatEmphasis(escaped) {
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

function decoratePriorityPrefix(html) {
  return html.replace(
    /^(P[0-3])(\.\d+)?(\s+[—-])/,
    (_m, prio, sub = "", sep) =>
      `<span class="prio-badge prio-${prio.toLowerCase()}">${prio}${sub}</span>${sep}`,
  );
}

function splitTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line) {
  return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line.trim());
}

export function parseContextMarkdown(rawMarkdown) {
  const lines = normalizeNewlines(rawMarkdown).split("\n");
  const slugCounts = new Map();

  function uniqueSlug(rawText) {
    const base = slugifyHeading(rawText) || "secao";
    const count = slugCounts.get(base) || 0;
    slugCounts.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  }

  let docTitle = "SOC Academy — Guia do Projeto";
  const introBlocks = [];
  const chapters = [];
  let currentChapter = null;

  const pushBlock = (block) => {
    if (currentChapter) {
      currentChapter.blocks.push(block);
    } else {
      introBlocks.push(block);
    }
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed || /^---+$/.test(trimmed)) {
      i += 1;
      continue;
    }

    // H1 Document Title
    if (line.startsWith("# ") && !currentChapter && introBlocks.length === 0) {
      docTitle = stripMarkdownPlain(line.slice(2));
      i += 1;
      continue;
    }

    // H2 Chapter
    if (line.startsWith("## ")) {
      const rawHeading = line.slice(3).trim();
      const plainHeading = stripMarkdownPlain(rawHeading);
      const id = uniqueSlug(plainHeading);
      currentChapter = {
        id,
        title: plainHeading,
        rawTitle: rawHeading,
        subsections: [],
        blocks: [],
      };
      chapters.push(currentChapter);
      i += 1;
      continue;
    }

    // H3 or H4 Heading
    if (line.startsWith("### ") || line.startsWith("#### ")) {
      const level = line.startsWith("#### ") ? 4 : 3;
      const rawHeading = line.slice(level + 1).trim();
      const plainHeading = stripMarkdownPlain(rawHeading);
      const id = uniqueSlug(plainHeading);
      if (currentChapter) {
        currentChapter.subsections.push({
          id,
          level,
          title: plainHeading,
        });
      }
      pushBlock({ type: "heading", level, id, raw: rawHeading, plain: plainHeading });
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing fence
      pushBlock({ type: "code", lang, text: codeLines.join("\n") });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      pushBlock({ type: "blockquote", lines: quoteLines });
      continue;
    }

    // Markdown Table
    if (
      trimmed.startsWith("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(lines[i]);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      pushBlock({ type: "table", headers, rows });
      continue;
    }

    // Unordered list (supports 1 level of nested bullets)
    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const match = lines[i].match(/^(\s*)[-*]\s+(.*)$/);
        const indent = match[1].length;
        const content = match[2].trim();
        if (indent >= 2 && items.length > 0) {
          items[items.length - 1].children.push(content);
        } else {
          items.push({ text: content, children: [] });
        }
        i += 1;
      }
      pushBlock({ type: "ul", items });
      continue;
    }

    // Ordered list (supports nested bullets beneath numbered items)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length) {
        const cur = lines[i];
        const ordMatch = cur.match(/^\s*\d+\.\s+(.*)$/);
        const subMatch = cur.match(/^\s{2,}[-*]\s+(.*)$/);
        if (ordMatch) {
          items.push({ text: ordMatch[1].trim(), children: [] });
          i += 1;
        } else if (subMatch && items.length > 0) {
          items[items.length - 1].children.push(subMatch[1].trim());
          i += 1;
        } else {
          break;
        }
      }
      pushBlock({ type: "ol", items });
      continue;
    }

    // Paragraph (join contiguous plain lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,4}\s|---|```|>|\||[-*]\s|\d+\.\s)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      pushBlock({ type: "paragraph", lines: paraLines });
    } else {
      i += 1;
    }
  }

  return { docTitle, introBlocks, chapters };
}

function renderBlock(block) {
  switch (block.type) {
    case "heading": {
      const inner = decoratePriorityPrefix(renderInline(block.raw));
      const tag = block.level === 4 ? "h4" : "h3";
      return `<${tag} id="${block.id}" class="doc-h${block.level}">${inner}<a class="anchor-link" href="#${block.id}" aria-label="Link para ${escapeHtml(block.plain)}">#</a></${tag}>`;
    }
    case "paragraph": {
      const joined = block.lines
        .map((l) => renderInline(l.replace(/\s{2}$/, "")))
        .join("<br />");
      return `<p>${joined}</p>`;
    }
    case "blockquote": {
      const paragraphs = [];
      let buf = [];
      for (const l of block.lines) {
        if (!l.trim()) {
          if (buf.length) {
            paragraphs.push(`<p>${renderInline(buf.join(" "))}</p>`);
            buf = [];
          }
        } else {
          buf.push(l.trim());
        }
      }
      if (buf.length) {
        paragraphs.push(`<p>${renderInline(buf.join(" "))}</p>`);
      }
      return `<blockquote class="callout">${paragraphs.join("")}</blockquote>`;
    }
    case "code": {
      const label = block.lang
        ? `<div class="code-lang">${escapeHtml(block.lang)}</div>`
        : "";
      return `<div class="code-wrap">${label}<pre><code>${escapeHtml(block.text)}</code></pre></div>`;
    }
    case "table": {
      const thead = block.headers.map((h) => `<th>${renderInline(h)}</th>`).join("");
      const tbody = block.rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join("")}</tr>`,
        )
        .join("");
      return `<div class="table-wrap"><table><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`;
    }
    case "ul": {
      const items = block.items
        .map((item) => {
          const sub =
            item.children.length > 0
              ? `<ul>${item.children.map((c) => `<li>${renderInline(c)}</li>`).join("")}</ul>`
              : "";
          return `<li>${renderInline(item.text)}${sub}</li>`;
        })
        .join("");
      return `<ul>${items}</ul>`;
    }
    case "ol": {
      const items = block.items
        .map((item) => {
          const sub =
            item.children.length > 0
              ? `<ul>${item.children.map((c) => `<li>${renderInline(c)}</li>`).join("")}</ul>`
              : "";
          return `<li>${renderInline(item.text)}${sub}</li>`;
        })
        .join("");
      return `<ol>${items}</ol>`;
    }
    default:
      return "";
  }
}

export function buildProjectGuideHtml(markdownSource) {
  const sourceHash = computeSourceHash(markdownSource);
  const { docTitle, introBlocks, chapters } = parseContextMarkdown(markdownSource);

  const sidebarItemsHtml = chapters
    .map(
      (ch, idx) => `
      <li>
        <a href="#${ch.id}" class="nav-link" data-chapter-link="${ch.id}">
          <span class="nav-num">${String(idx + 1).padStart(2, "0")}</span>
          <span class="nav-label">${escapeHtml(ch.title.replace(/^\d+\.\s*/, ""))}</span>
        </a>
      </li>`,
    )
    .join("");

  const techDocsLinks = [
    { label: "PROJECT_CONTEXT.md (Fonte)", href: "../PROJECT_CONTEXT.md" },
    { label: "ARCHITECTURE.md", href: "../ARCHITECTURE.md" },
    { label: "DATABASE.md", href: "../DATABASE.md" },
    { label: "SECURITY.md", href: "../SECURITY.md" },
    { label: "DEPLOYMENT.md", href: "../DEPLOYMENT.md" },
    { label: "TESTING.md", href: "../TESTING.md" },
    { label: "CURRICULUM_RESEARCH.md", href: "../CURRICULUM_RESEARCH.md" },
    {
      label: "ADR 0007 (Roadmap v2)",
      href: "../ADR/0007-roadmap-v2-progressive-curriculum.md",
    },
    {
      label: "ADR 0005 (Hospedagem Web)",
      href: "../ADR/0005-public-https-private-access-hosting.md",
    },
    { label: "CHANGELOG.md", href: "../../CHANGELOG.md" },
  ]
    .map(
      (doc) =>
        `<li><a href="${doc.href}" class="doc-ref-link">${escapeHtml(doc.label)}</a></li>`,
    )
    .join("");

  const chaptersHtml = chapters
    .map((ch, idx) => {
      const prev = idx > 0 ? chapters[idx - 1] : null;
      const next = idx < chapters.length - 1 ? chapters[idx + 1] : null;
      const blocksHtml = ch.blocks.map(renderBlock).join("\n");

      const footerNav = `
        <nav class="chapter-pager" aria-label="Navegação entre capítulos">
          ${
            prev
              ? `<a class="pager-btn pager-prev" href="#${prev.id}">
                  <span class="pager-meta">Capítulo anterior</span>
                  <span class="pager-title">${escapeHtml(prev.title)}</span>
                </a>`
              : `<span></span>`
          }
          ${
            next
              ? `<a class="pager-btn pager-next" href="#${next.id}">
                  <span class="pager-meta">Próximo capítulo</span>
                  <span class="pager-title">${escapeHtml(next.title)}</span>
                </a>`
              : `<span></span>`
          }
        </nav>`;

      return `
      <section id="${ch.id}" class="chapter-card" data-chapter-section="${ch.id}" data-chapter-title="${escapeHtml(ch.title)}">
        <div class="chapter-header">
          <span class="chapter-pill">Capítulo ${String(idx + 1).padStart(2, "0")}</span>
          <h2 class="chapter-title">
            ${escapeHtml(ch.title)}
            <a class="anchor-link" href="#${ch.id}" aria-label="Link para ${escapeHtml(ch.title)}">#</a>
          </h2>
        </div>
        <div class="chapter-body">
          ${blocksHtml}
        </div>
        ${footerNav}
      </section>`;
    })
    .join("\n");

  const tocGroupsHtml = chapters
    .map((ch) => {
      const subs = ch.subsections
        .filter((s) => s.level === 3)
        .map(
          (s) =>
            `<li><a href="#${s.id}" class="toc-sublink" data-toc-link="${s.id}">${escapeHtml(s.title)}</a></li>`,
        )
        .join("");
      return `
        <li class="toc-group" data-toc-chapter="${ch.id}">
          <a href="#${ch.id}" class="toc-link" data-toc-link="${ch.id}">${escapeHtml(ch.title)}</a>
          ${subs ? `<ul class="toc-sublist">${subs}</ul>` : ""}
        </li>`;
    })
    .join("");

  const safeChapterList = JSON.stringify(
    chapters.map((c) => ({ id: c.id, title: c.title })),
  ).replace(/</g, "\\u003c");

  const gapsChapterId =
    chapters.find((c) => c.id.includes("o-que-falta"))?.id ?? chapters[0]?.id ?? "top";
  const publishChapterId =
    chapters.find((c) => c.id.includes("situacao-especifica-da-publicacao"))?.id ??
    chapters[0]?.id ??
    "top";
  const curriculumChapterId =
    chapters.find((c) => c.id.includes("curriculo-oficial"))?.id ??
    chapters[0]?.id ??
    "top";

  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="soc-source-file" content="docs/PROJECT_CONTEXT.md" />
    <meta name="soc-source-sha256" content="${sourceHash}" />
    <title>${escapeHtml(docTitle)}</title>
    <style>
      :root {
        --bg-canvas: #070c16;
        --bg-sidebar: #0a101d;
        --bg-surface: #0f1727;
        --bg-elevated: #141f35;
        --bg-hover: #192844;
        --bg-active: #12233f;
        --border-subtle: #1b2840;
        --border-strong: #273a5c;
        --border-accent: rgba(14, 165, 233, 0.42);
        --text-primary: #f1f5f9;
        --text-secondary: #94a3b8;
        --text-muted: #64748b;
        --accent-primary: #0ea5e9;
        --accent-cyan: #38bdf8;
        --accent-soft: rgba(14, 165, 233, 0.14);
        --status-success: #22c55e;
        --status-success-soft: rgba(34, 197, 94, 0.14);
        --status-warning: #f59e0b;
        --status-warning-soft: rgba(245, 158, 11, 0.15);
        --status-danger: #ef4444;
        --status-danger-soft: rgba(239, 68, 68, 0.15);
        --sidebar-width: 280px;
        --toc-width: 248px;
        --topbar-height: 62px;
      }

      *,
      *::before,
      *::after {
        box-sizing: border-box;
      }

      html {
        scroll-behavior: smooth;
        background-color: var(--bg-canvas);
        color: var(--text-primary);
        scrollbar-color: var(--border-strong) var(--bg-canvas);
        scrollbar-width: thin;
      }

      ::-webkit-scrollbar {
        width: 8px;
        height: 8px;
      }

      ::-webkit-scrollbar-track {
        background: var(--bg-canvas);
      }

      ::-webkit-scrollbar-thumb {
        background: var(--border-strong);
        border-radius: 999px;
      }

      body {
        margin: 0;
        font-family:
          system-ui,
          -apple-system,
          "Segoe UI",
          Roboto,
          Ubuntu,
          sans-serif;
        font-size: 15px;
        line-height: 1.65;
        background-color: var(--bg-canvas);
        color: var(--text-primary);
        -webkit-font-smoothing: antialiased;
      }

      a {
        color: var(--accent-cyan);
        text-decoration: none;
      }

      a:hover {
        text-decoration: underline;
      }

      :focus-visible {
        outline: 2px solid var(--accent-cyan);
        outline-offset: 2px;
      }

      .skip-link {
        position: absolute;
        left: -9999px;
        top: 8px;
        z-index: 100;
        background: var(--accent-primary);
        color: #ffffff;
        padding: 8px 14px;
        border-radius: 8px;
        font-weight: 600;
      }

      .skip-link:focus {
        left: 12px;
      }

      /* Top Bar */
      .topbar {
        position: sticky;
        top: 0;
        z-index: 40;
        height: var(--topbar-height);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 0 18px;
        background-color: var(--bg-sidebar);
        border-bottom: 1px solid var(--border-subtle);
      }

      .topbar-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 36px;
        padding: 0 10px;
        border-radius: 8px;
        border: 1px solid var(--border-subtle);
        background-color: var(--bg-surface);
        color: var(--text-secondary);
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        transition:
          border-color 0.15s ease,
          color 0.15s ease,
          background-color 0.15s ease;
      }

      .icon-btn:hover {
        border-color: var(--border-strong);
        color: var(--text-primary);
        background-color: var(--bg-elevated);
      }

      .brand {
        display: flex;
        align-items: center;
        gap: 10px;
        color: var(--text-primary);
        font-weight: 700;
        font-size: 14px;
        letter-spacing: -0.01em;
        white-space: nowrap;
      }

      .brand:hover {
        text-decoration: none;
      }

      .brand-mark {
        width: 32px;
        height: 32px;
        border-radius: 8px;
        display: grid;
        place-items: center;
        background-color: var(--accent-soft);
        border: 1px solid var(--border-accent);
        color: var(--accent-cyan);
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 12px;
        font-weight: 700;
      }

      .version-pill {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 6px;
        background-color: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
        color: var(--accent-cyan);
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 11px;
        font-weight: 600;
      }

      /* Search */
      .search-box {
        position: relative;
        flex: 1;
        max-width: 520px;
      }

      .search-input-wrap {
        position: relative;
        display: flex;
        align-items: center;
      }

      .search-icon {
        position: absolute;
        left: 11px;
        color: var(--text-muted);
        pointer-events: none;
        font-size: 13px;
      }

      #portal-search {
        width: 100%;
        height: 38px;
        padding: 0 74px 0 32px;
        border-radius: 9px;
        border: 1px solid var(--border-subtle);
        background-color: var(--bg-surface);
        color: var(--text-primary);
        font-size: 13px;
        transition: border-color 0.15s ease;
      }

      #portal-search::placeholder {
        color: var(--text-muted);
      }

      #portal-search:focus {
        border-color: var(--accent-primary);
        outline: none;
      }

      .search-kbd {
        position: absolute;
        right: 10px;
        padding: 2px 6px;
        border-radius: 5px;
        border: 1px solid var(--border-strong);
        background-color: var(--bg-elevated);
        color: var(--text-muted);
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 11px;
        pointer-events: none;
      }

      .search-clear {
        position: absolute;
        right: 10px;
        display: none;
        padding: 2px 7px;
        border-radius: 5px;
        border: 1px solid var(--border-strong);
        background-color: var(--bg-elevated);
        color: var(--text-secondary);
        font-size: 11px;
        cursor: pointer;
      }

      .search-clear.visible {
        display: inline-flex;
      }

      .search-results {
        position: absolute;
        top: calc(100% + 6px);
        left: 0;
        right: 0;
        max-height: 420px;
        overflow-y: auto;
        background-color: var(--bg-surface);
        border: 1px solid var(--border-strong);
        border-radius: 12px;
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
        display: none;
        z-index: 60;
      }

      .search-results.open {
        display: block;
      }

      .search-meta {
        padding: 8px 12px;
        font-size: 11px;
        color: var(--text-muted);
        border-bottom: 1px solid var(--border-subtle);
        display: flex;
        justify-content: space-between;
      }

      .search-item {
        display: block;
        width: 100%;
        padding: 10px 12px;
        border: 0;
        border-bottom: 1px solid var(--border-subtle);
        background: transparent;
        color: inherit;
        text-align: left;
        cursor: pointer;
      }

      .search-item:last-child {
        border-bottom: 0;
      }

      .search-item:hover,
      .search-item[aria-selected="true"] {
        background-color: var(--bg-active);
      }

      .search-item-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        margin-bottom: 3px;
      }

      .search-item-chapter {
        font-size: 11px;
        font-weight: 600;
        color: var(--accent-cyan);
      }

      .search-item-section {
        font-size: 13px;
        font-weight: 600;
        color: var(--text-primary);
      }

      .search-item-snippet {
        font-size: 12px;
        color: var(--text-secondary);
        line-height: 1.45;
      }

      .search-item-snippet mark {
        background-color: var(--status-warning-soft);
        color: var(--status-warning);
        padding: 0 2px;
        border-radius: 3px;
      }

      .search-empty {
        padding: 18px 14px;
        text-align: center;
        font-size: 13px;
        color: var(--text-muted);
      }

      /* Shell Layout */
      .portal-layout {
        display: grid;
        grid-template-columns: var(--sidebar-width) minmax(0, 1fr) var(--toc-width);
        min-height: calc(100vh - var(--topbar-height));
      }

      body.sidebar-collapsed .portal-layout {
        grid-template-columns: 0 minmax(0, 1fr) var(--toc-width);
      }

      /* Left Sidebar */
      .sidebar {
        position: sticky;
        top: var(--topbar-height);
        height: calc(100vh - var(--topbar-height));
        overflow-y: auto;
        background-color: var(--bg-sidebar);
        border-right: 1px solid var(--border-subtle);
        padding: 18px 14px 28px;
        transition: opacity 0.15s ease;
      }

      body.sidebar-collapsed .sidebar {
        padding: 0;
        overflow: hidden;
        border-right: 0;
        opacity: 0;
        pointer-events: none;
      }

      .sidebar-heading {
        margin: 14px 8px 8px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--text-muted);
      }

      .sidebar-heading:first-child {
        margin-top: 0;
      }

      .nav-list,
      .doc-ref-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .nav-link {
        display: flex;
        align-items: flex-start;
        gap: 9px;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid transparent;
        color: var(--text-secondary);
        font-size: 13px;
        line-height: 1.35;
        transition:
          background-color 0.12s ease,
          color 0.12s ease,
          border-color 0.12s ease;
      }

      .nav-link:hover {
        background-color: var(--bg-surface);
        color: var(--text-primary);
        text-decoration: none;
      }

      .nav-link.active {
        background-color: var(--bg-active);
        border-color: var(--border-accent);
        color: var(--text-primary);
        font-weight: 600;
      }

      .nav-num {
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 11px;
        font-weight: 700;
        color: var(--accent-cyan);
        margin-top: 2px;
        flex-shrink: 0;
      }

      .doc-ref-link {
        display: block;
        padding: 6px 10px;
        border-radius: 7px;
        font-size: 12px;
        color: var(--text-secondary);
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      }

      .doc-ref-link:hover {
        background-color: var(--bg-surface);
        color: var(--accent-cyan);
        text-decoration: none;
      }

      /* Main Reading Area */
      .main-content {
        min-width: 0;
        max-width: 960px;
        width: 100%;
        margin: 0 auto;
        padding: 22px 28px 64px;
      }

      .breadcrumbs {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;
        font-size: 12px;
        color: var(--text-muted);
      }

      .breadcrumbs strong {
        color: var(--accent-cyan);
        font-weight: 600;
      }

      .hero-card {
        background-color: var(--bg-surface);
        border: 1px solid var(--border-accent);
        border-radius: 16px;
        padding: 24px 26px;
        margin-bottom: 24px;
      }

      .hero-meta-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 12px;
      }

      .meta-badge {
        display: inline-flex;
        align-items: center;
        padding: 3px 9px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 600;
        border: 1px solid var(--border-subtle);
        background-color: var(--bg-elevated);
        color: var(--text-secondary);
      }

      .meta-badge.accent {
        border-color: var(--border-accent);
        background-color: var(--accent-soft);
        color: var(--accent-cyan);
      }

      .meta-badge.success {
        border-color: rgba(34, 197, 94, 0.35);
        background-color: var(--status-success-soft);
        color: var(--status-success);
      }

      .hero-title {
        margin: 0 0 12px;
        font-size: 26px;
        line-height: 1.25;
        letter-spacing: -0.02em;
        color: var(--text-primary);
      }

      .hero-intro p {
        margin: 8px 0;
        color: var(--text-secondary);
        font-size: 14px;
      }

      .hero-actions {
        margin-top: 16px;
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }

      .btn-primary,
      .btn-secondary {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 14px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        text-decoration: none;
      }

      .btn-primary {
        background-color: var(--accent-primary);
        color: #ffffff;
      }

      .btn-primary:hover {
        opacity: 0.92;
        text-decoration: none;
      }

      .btn-secondary {
        background-color: var(--bg-elevated);
        border: 1px solid var(--border-strong);
        color: var(--text-primary);
      }

      .btn-secondary:hover {
        border-color: var(--border-accent);
        text-decoration: none;
      }

      /* Chapter Cards */
      .chapter-card {
        background-color: var(--bg-surface);
        border: 1px solid var(--border-subtle);
        border-radius: 16px;
        padding: 24px 26px;
        margin-bottom: 22px;
        scroll-margin-top: calc(var(--topbar-height) + 18px);
      }

      .chapter-card.flash-target,
      .doc-h3.flash-target,
      .doc-h4.flash-target {
        box-shadow: 0 0 0 2px var(--accent-cyan);
        border-radius: 12px;
        transition: box-shadow 0.4s ease;
      }

      .chapter-header {
        border-bottom: 1px solid var(--border-subtle);
        padding-bottom: 14px;
        margin-bottom: 18px;
      }

      .chapter-pill {
        display: inline-block;
        margin-bottom: 8px;
        padding: 2px 8px;
        border-radius: 6px;
        background-color: var(--accent-soft);
        border: 1px solid var(--border-accent);
        color: var(--accent-cyan);
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 11px;
        font-weight: 700;
      }

      .chapter-title {
        margin: 0;
        font-size: 20px;
        line-height: 1.3;
        color: var(--text-primary);
      }

      .doc-h3 {
        margin: 24px 0 10px;
        font-size: 16px;
        line-height: 1.35;
        color: var(--text-primary);
        scroll-margin-top: calc(var(--topbar-height) + 18px);
      }

      .doc-h4 {
        margin: 18px 0 8px;
        font-size: 14px;
        line-height: 1.4;
        color: var(--accent-cyan);
        scroll-margin-top: calc(var(--topbar-height) + 18px);
      }

      .anchor-link {
        margin-left: 8px;
        color: var(--text-muted);
        font-weight: 400;
        opacity: 0.4;
        font-size: 0.85em;
      }

      .chapter-title:hover .anchor-link,
      .doc-h3:hover .anchor-link,
      .doc-h4:hover .anchor-link {
        opacity: 1;
        color: var(--accent-cyan);
        text-decoration: none;
      }

      .chapter-body p {
        margin: 10px 0;
        color: var(--text-secondary);
      }

      .chapter-body strong {
        color: var(--text-primary);
      }

      .chapter-body ul,
      .chapter-body ol {
        margin: 10px 0 14px;
        padding-left: 22px;
        color: var(--text-secondary);
      }

      .chapter-body li {
        margin: 5px 0;
      }

      .chapter-body a,
      .hero-intro a,
      .chapter-body p,
      .chapter-body li {
        overflow-wrap: anywhere;
        word-break: break-word;
      }

      .chapter-body code,
      .hero-intro code {
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 0.88em;
        background-color: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
        border-radius: 5px;
        padding: 1px 5px;
        color: var(--accent-cyan);
        overflow-wrap: anywhere;
        word-break: break-word;
      }

      .code-wrap {
        margin: 14px 0;
        border-radius: 10px;
        border: 1px solid var(--border-strong);
        background-color: var(--bg-canvas);
        overflow: hidden;
      }

      .code-lang {
        padding: 5px 12px;
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 11px;
        color: var(--text-muted);
        background-color: var(--bg-sidebar);
        border-bottom: 1px solid var(--border-subtle);
        text-transform: uppercase;
      }

      .code-wrap pre {
        margin: 0;
        padding: 14px;
        overflow-x: auto;
      }

      .code-wrap pre code {
        border: 0;
        background: transparent;
        padding: 0;
        color: var(--text-primary);
        font-size: 12.5px;
        line-height: 1.55;
        overflow-wrap: normal;
        word-break: normal;
      }

      .callout {
        margin: 14px 0;
        padding: 12px 16px;
        border-left: 3px solid var(--accent-primary);
        border-radius: 0 10px 10px 0;
        background-color: var(--bg-elevated);
        color: var(--text-secondary);
      }

      .callout p {
        margin: 6px 0;
      }

      .table-wrap {
        margin: 14px 0;
        overflow-x: auto;
        border: 1px solid var(--border-subtle);
        border-radius: 10px;
      }

      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }

      th {
        background-color: var(--bg-elevated);
        color: var(--text-primary);
        text-align: left;
        font-weight: 600;
        padding: 10px 12px;
        border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }

      td {
        padding: 9px 12px;
        border-bottom: 1px solid var(--border-subtle);
        color: var(--text-secondary);
        vertical-align: top;
      }

      tr:last-child td {
        border-bottom: 0;
      }

      tbody tr:hover td {
        background-color: rgba(20, 31, 53, 0.55);
      }

      .prio-badge {
        display: inline-block;
        padding: 2px 7px;
        border-radius: 5px;
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 11px;
        font-weight: 700;
        vertical-align: middle;
      }

      .prio-p0 {
        background-color: var(--status-danger-soft);
        color: var(--status-danger);
        border: 1px solid rgba(239, 68, 68, 0.35);
      }

      .prio-p1 {
        background-color: var(--status-warning-soft);
        color: var(--status-warning);
        border: 1px solid rgba(245, 158, 11, 0.35);
      }

      .prio-p2 {
        background-color: var(--accent-soft);
        color: var(--accent-cyan);
        border: 1px solid var(--border-accent);
      }

      .prio-p3 {
        background-color: var(--bg-elevated);
        color: var(--text-secondary);
        border: 1px solid var(--border-strong);
      }

      /* Chapter Pager */
      .chapter-pager {
        margin-top: 22px;
        padding-top: 16px;
        border-top: 1px solid var(--border-subtle);
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }

      .pager-btn {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid var(--border-subtle);
        background-color: var(--bg-elevated);
        transition: border-color 0.15s ease;
      }

      .pager-btn:hover {
        border-color: var(--border-accent);
        text-decoration: none;
      }

      .pager-next {
        text-align: right;
      }

      .pager-meta {
        font-size: 11px;
        color: var(--text-muted);
      }

      .pager-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--text-primary);
      }

      /* Right TOC */
      .toc-panel {
        position: sticky;
        top: var(--topbar-height);
        height: calc(100vh - var(--topbar-height));
        overflow-y: auto;
        padding: 20px 14px 28px;
        border-left: 1px solid var(--border-subtle);
        background-color: var(--bg-canvas);
      }

      .toc-title {
        margin: 0 0 10px 6px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--text-muted);
      }

      .toc-list,
      .toc-sublist {
        list-style: none;
        margin: 0;
        padding: 0;
      }

      .toc-group {
        margin-bottom: 6px;
      }

      .toc-link,
      .toc-sublink {
        display: block;
        padding: 4px 8px;
        border-left: 2px solid transparent;
        font-size: 12px;
        line-height: 1.35;
        color: var(--text-muted);
      }

      .toc-sublist {
        padding-left: 10px;
        margin-top: 2px;
      }

      .toc-link:hover,
      .toc-sublink:hover {
        color: var(--text-primary);
        text-decoration: none;
      }

      .toc-link.active,
      .toc-sublink.active {
        border-left-color: var(--accent-cyan);
        color: var(--accent-cyan);
        font-weight: 600;
      }

      /* Back to Top */
      .back-to-top {
        position: fixed;
        right: 22px;
        bottom: 22px;
        z-index: 45;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 9px 13px;
        border-radius: 999px;
        border: 1px solid var(--border-accent);
        background-color: var(--bg-elevated);
        color: var(--accent-cyan);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        opacity: 0;
        pointer-events: none;
        transform: translateY(8px);
        transition:
          opacity 0.2s ease,
          transform 0.2s ease;
      }

      .back-to-top.visible {
        opacity: 1;
        pointer-events: auto;
        transform: translateY(0);
      }

      .mobile-backdrop {
        display: none;
      }

      /* Responsive */
      @media (max-width: 1240px) {
        .portal-layout,
        body.sidebar-collapsed .portal-layout {
          grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
        }

        body.sidebar-collapsed .portal-layout {
          grid-template-columns: 0 minmax(0, 1fr);
        }

        .toc-panel {
          display: none;
        }
      }

      @media (max-width: 960px) {
        .portal-layout,
        body.sidebar-collapsed .portal-layout {
          grid-template-columns: minmax(0, 1fr);
        }

        .sidebar {
          position: fixed;
          top: var(--topbar-height);
          left: 0;
          width: min(84vw, 300px);
          z-index: 55;
          transform: translateX(-100%);
          transition: transform 0.2s ease;
          opacity: 1;
          pointer-events: auto;
          padding: 18px 14px 28px;
          border-right: 1px solid var(--border-strong);
        }

        body.mobile-drawer-open .sidebar {
          transform: translateX(0);
        }

        .mobile-backdrop {
          position: fixed;
          inset: var(--topbar-height) 0 0 0;
          background: rgba(4, 8, 16, 0.72);
          z-index: 50;
        }

        body.mobile-drawer-open .mobile-backdrop {
          display: block;
        }

        .main-content {
          padding: 18px 14px 64px;
        }

        .hero-card,
        .chapter-card {
          padding: 18px 16px;
        }

        .hero-title {
          font-size: 21px;
        }

        .chapter-pager {
          grid-template-columns: 1fr;
        }

        .version-pill,
        .search-kbd,
        .brand-sub {
          display: none;
        }
      }
    </style>
  </head>
  <body id="top">
    <a href="#main-content" class="skip-link">Pular para o conteúdo principal</a>

    <header class="topbar">
      <div class="topbar-left">
        <button
          id="btn-toggle-sidebar"
          type="button"
          class="icon-btn"
          aria-controls="portal-sidebar"
          aria-expanded="true"
          aria-label="Alternar menu lateral"
        >
          <span aria-hidden="true">☰</span>
          <span>Menu</span>
        </button>

        <a href="#top" class="brand">
          <span class="brand-mark" aria-hidden="true">SA</span>
          <span>SOC Academy<span class="brand-sub"> · Guia do Projeto</span></span>
        </a>
        <span class="version-pill">v0.4.0</span>
      </div>

      <div class="search-box" role="search">
        <div class="search-input-wrap">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input
            id="portal-search"
            type="search"
            autocomplete="off"
            placeholder="Pesquisar visão, currículo, ADRs, pendências P0–P3..."
            aria-label="Pesquisar na documentação da SOC Academy"
            aria-controls="search-results"
            aria-expanded="false"
          />
          <span id="search-kbd" class="search-kbd" aria-hidden="true">Ctrl+K</span>
          <button
            id="btn-clear-search"
            type="button"
            class="search-clear"
            aria-label="Limpar pesquisa"
          >
            Limpar
          </button>
        </div>
        <div
          id="search-results"
          class="search-results"
          role="listbox"
          aria-label="Resultados da pesquisa"
        ></div>
      </div>
    </header>

    <div id="mobile-backdrop" class="mobile-backdrop" aria-hidden="true"></div>

    <div class="portal-layout">
      <aside id="portal-sidebar" class="sidebar" aria-label="Navegação de capítulos">
        <p class="sidebar-heading">Capítulos (${chapters.length})</p>
        <ul class="nav-list">
          ${sidebarItemsHtml}
        </ul>

        <p class="sidebar-heading">Documentos Técnicos</p>
        <ul class="doc-ref-list">
          ${techDocsLinks}
        </ul>
      </aside>

      <main id="main-content" class="main-content">
        <nav class="breadcrumbs" aria-label="Caminho atual">
          <a href="#top">SOC Academy</a>
          <span aria-hidden="true">/</span>
          <span>Guia do Projeto</span>
          <span aria-hidden="true">/</span>
          <strong id="breadcrumb-current">Visão Geral</strong>
        </nav>

        <section class="hero-card" aria-label="Resumo do documento">
          <div class="hero-meta-row">
            <span class="meta-badge accent">Fonte única: docs/PROJECT_CONTEXT.md</span>
            <span class="meta-badge success">7 Grandes Etapas · 43 Tópicos</span>
            <span class="meta-badge">Portal offline sem backend</span>
          </div>
          <h1 class="hero-title">${escapeHtml(docTitle)}</h1>
          <div class="hero-intro">
            ${introBlocks.map(renderBlock).join("\n")}
          </div>
          <div class="hero-actions">
            <a class="btn-primary" href="#${gapsChapterId}">
              Ver Auditoria de Pendências (P0–P3)
            </a>
            <a class="btn-secondary" href="#${publishChapterId}">
              Situação da Publicação Web
            </a>
            <a class="btn-secondary" href="#${curriculumChapterId}">
              Mapa dos 43 Tópicos
            </a>
          </div>
        </section>

        ${chaptersHtml}
      </main>

      <aside class="toc-panel" aria-label="Índice da página">
        <p class="toc-title">Índice Completo</p>
        <ul class="toc-list">
          ${tocGroupsHtml}
        </ul>
      </aside>
    </div>

    <button id="btn-back-top" type="button" class="back-to-top" aria-label="Voltar ao topo">
      ↑ Topo
    </button>

    <script>
      (function () {
        const CHAPTERS = ${safeChapterList};

        const body = document.body;
        const sidebarBtn = document.getElementById("btn-toggle-sidebar");
        const mobileBackdrop = document.getElementById("mobile-backdrop");
        const searchInput = document.getElementById("portal-search");
        const searchResults = document.getElementById("search-results");
        const searchKbd = document.getElementById("search-kbd");
        const clearBtn = document.getElementById("btn-clear-search");
        const breadcrumbCurrent = document.getElementById("breadcrumb-current");
        const backToTopBtn = document.getElementById("btn-back-top");

        const navLinks = Array.from(document.querySelectorAll("[data-chapter-link]"));
        const tocLinks = Array.from(document.querySelectorAll("[data-toc-link]"));
        const chapterSections = Array.from(
          document.querySelectorAll("[data-chapter-section]"),
        );

        // Build search index directly from rendered DOM (zero duplicated text)
        const SEARCH_INDEX = [];
        chapterSections.forEach(function (sec) {
          const chapterId = sec.getAttribute("data-chapter-section") || "";
          const chapterTitle = sec.getAttribute("data-chapter-title") || "";
          let currentId = chapterId;
          let currentSectionTitle = chapterTitle;

          SEARCH_INDEX.push({
            id: chapterId,
            chapterId: chapterId,
            chapterTitle: chapterTitle,
            sectionTitle: chapterTitle,
            text: chapterTitle,
          });

          const nodes = sec.querySelectorAll(
            ".chapter-body h3, .chapter-body h4, .chapter-body p, .chapter-body li, .chapter-body tbody tr, .chapter-body pre",
          );
          nodes.forEach(function (el) {
            if (el.tagName === "H3" || el.tagName === "H4") {
              const headingText = (el.textContent || "").replace(/#\\s*$/, "").trim();
              currentId = el.id || chapterId;
              currentSectionTitle = headingText || chapterTitle;
              SEARCH_INDEX.push({
                id: currentId,
                chapterId: chapterId,
                chapterTitle: chapterTitle,
                sectionTitle: currentSectionTitle,
                text: currentSectionTitle,
              });
              return;
            }
            const clean = (el.textContent || "").replace(/\\s+/g, " ").trim();
            if (clean.length >= 4) {
              SEARCH_INDEX.push({
                id: currentId,
                chapterId: chapterId,
                chapterTitle: chapterTitle,
                sectionTitle: currentSectionTitle,
                text: clean,
              });
            }
          });
        });

        function isMobileViewport() {
          return window.innerWidth <= 960;
        }

        function closeMobileDrawer() {
          body.classList.remove("mobile-drawer-open");
          sidebarBtn.setAttribute("aria-expanded", "false");
        }

        sidebarBtn.addEventListener("click", function () {
          if (isMobileViewport()) {
            const willOpen = !body.classList.contains("mobile-drawer-open");
            body.classList.toggle("mobile-drawer-open", willOpen);
            sidebarBtn.setAttribute("aria-expanded", String(willOpen));
          } else {
            const willCollapse = !body.classList.contains("sidebar-collapsed");
            body.classList.toggle("sidebar-collapsed", willCollapse);
            sidebarBtn.setAttribute("aria-expanded", String(!willCollapse));
          }
        });

        mobileBackdrop.addEventListener("click", closeMobileDrawer);

        navLinks.forEach(function (link) {
          link.addEventListener("click", function () {
            if (isMobileViewport()) closeMobileDrawer();
          });
        });

        function normalizeText(str) {
          return str
            .normalize("NFD")
            .replace(/[\\u0300-\\u036f]/g, "")
            .toLowerCase();
        }

        function escapeHtmlClient(str) {
          return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
        }

        function buildHighlightedSnippet(text, queryTerms) {
          const normalized = normalizeText(text);
          let firstPos = -1;
          for (const term of queryTerms) {
            const idx = normalized.indexOf(term);
            if (idx !== -1 && (firstPos === -1 || idx < firstPos)) {
              firstPos = idx;
            }
          }
          const start = firstPos > 48 ? firstPos - 48 : 0;
          const end = Math.min(text.length, start + 165);
          let snippet =
            (start > 0 ? "…" : "") +
            escapeHtmlClient(text.slice(start, end)) +
            (end < text.length ? "…" : "");

          for (const term of queryTerms) {
            if (term.length < 2) continue;
            const escapedTerm = term.replace(/[.*+?^$()|[\\]\\\\]/g, "\\\\$&");
            try {
              const rx = new RegExp("(" + escapedTerm + ")", "gi");
              snippet = snippet.replace(rx, "<mark>$1</mark>");
            } catch {
              // ignore regex edge case
            }
          }
          return snippet;
        }

        let activeResultIdx = -1;
        let currentMatches = [];

        function closeSearch() {
          searchResults.classList.remove("open");
          searchInput.setAttribute("aria-expanded", "false");
          activeResultIdx = -1;
        }

        function navigateToTarget(id) {
          const target = document.getElementById(id);
          if (!target) return;
          closeSearch();
          if (isMobileViewport()) closeMobileDrawer();
          window.history.replaceState(null, "", "#" + id);
          target.scrollIntoView({ behavior: "smooth", block: "start" });
          target.classList.add("flash-target");
          setTimeout(function () {
            target.classList.remove("flash-target");
          }, 1400);
        }

        function runSearch(rawQuery) {
          const trimmed = rawQuery.trim();
          const hasQuery = trimmed.length > 0;
          clearBtn.classList.toggle("visible", hasQuery);
          searchKbd.style.display = hasQuery ? "none" : "";

          if (trimmed.length < 2) {
            closeSearch();
            return;
          }

          const terms = normalizeText(trimmed).split(/\\s+/).filter(Boolean);
          const scored = [];
          const seenKeys = new Set();

          for (const entry of SEARCH_INDEX) {
            const haySection = normalizeText(
              entry.chapterTitle + " " + entry.sectionTitle,
            );
            const hayBody = normalizeText(entry.text);
            const hayAll = haySection + " " + hayBody;

            let allMatch = true;
            let score = 0;
            for (const term of terms) {
              if (!hayAll.includes(term)) {
                allMatch = false;
                break;
              }
              if (haySection.includes(term)) score += 10;
              if (hayBody.includes(term)) score += 3;
            }

            if (allMatch) {
              const dedupeKey = entry.id + "::" + entry.text.slice(0, 40);
              if (!seenKeys.has(dedupeKey)) {
                seenKeys.add(dedupeKey);
                scored.push({ entry, score });
              }
            }
          }

          scored.sort(function (a, b) {
            return b.score - a.score;
          });

          currentMatches = scored.slice(0, 14);
          activeResultIdx = currentMatches.length > 0 ? 0 : -1;

          if (currentMatches.length === 0) {
            searchResults.innerHTML =
              '<div class="search-empty">Nenhum resultado encontrado para "' +
              escapeHtmlClient(trimmed) +
              '".</div>';
          } else {
            const meta =
              '<div class="search-meta"><span>' +
              scored.length +
              " correspondência(s) encontrada(s)</span><span>Enter para navegar</span></div>";
            const items = currentMatches
              .map(function (item, idx) {
                const e = item.entry;
                const snippet = buildHighlightedSnippet(e.text, terms);
                return (
                  '<button type="button" class="search-item" role="option" aria-selected="' +
                  (idx === 0 ? "true" : "false") +
                  '" data-jump-id="' +
                  escapeHtmlClient(e.id) +
                  '">' +
                  '<div class="search-item-head">' +
                  '<span class="search-item-chapter">' +
                  escapeHtmlClient(e.chapterTitle) +
                  "</span>" +
                  (e.sectionTitle !== e.chapterTitle
                    ? '<span class="search-item-section">› ' +
                      escapeHtmlClient(e.sectionTitle) +
                      "</span>"
                    : "") +
                  "</div>" +
                  '<div class="search-item-snippet">' +
                  snippet +
                  "</div></button>"
                );
              })
              .join("");
            searchResults.innerHTML = meta + items;

            searchResults
              .querySelectorAll("[data-jump-id]")
              .forEach(function (btn) {
                btn.addEventListener("click", function () {
                  navigateToTarget(btn.getAttribute("data-jump-id"));
                });
              });
          }

          searchResults.classList.add("open");
          searchInput.setAttribute("aria-expanded", "true");
        }

        searchInput.addEventListener("input", function (e) {
          runSearch(e.target.value);
        });

        searchInput.addEventListener("keydown", function (e) {
          const buttons = searchResults.querySelectorAll("[data-jump-id]");
          if (e.key === "Escape") {
            closeSearch();
            searchInput.blur();
            return;
          }
          if (!buttons.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            activeResultIdx = (activeResultIdx + 1) % buttons.length;
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            activeResultIdx =
              (activeResultIdx - 1 + buttons.length) % buttons.length;
          } else if (e.key === "Enter" && activeResultIdx >= 0) {
            e.preventDefault();
            const targetId = buttons[activeResultIdx].getAttribute("data-jump-id");
            navigateToTarget(targetId);
            return;
          } else {
            return;
          }
          buttons.forEach(function (btn, idx) {
            btn.setAttribute("aria-selected", String(idx === activeResultIdx));
          });
        });

        clearBtn.addEventListener("click", function () {
          searchInput.value = "";
          runSearch("");
          searchInput.focus();
        });

        document.addEventListener("click", function (e) {
          if (!e.target.closest(".search-box")) {
            closeSearch();
          }
        });

        document.addEventListener("keydown", function (e) {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            searchInput.focus();
            searchInput.select();
          } else if (e.key === "Escape") {
            closeSearch();
            closeMobileDrawer();
          }
        });

        // Active chapter tracking + breadcrumbs + back-to-top
        function setActiveChapter(chapterId) {
          const found = CHAPTERS.find(function (c) {
            return c.id === chapterId;
          });
          if (found) {
            breadcrumbCurrent.textContent = found.title;
          }
          navLinks.forEach(function (link) {
            const active = link.getAttribute("data-chapter-link") === chapterId;
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
          tocLinks.forEach(function (link) {
            const active = link.getAttribute("data-toc-link") === chapterId;
            link.classList.toggle("active", active);
          });
        }

        function onScroll() {
          const y = window.scrollY || document.documentElement.scrollTop;
          backToTopBtn.classList.toggle("visible", y > 320);

          let activeId = CHAPTERS[0] ? CHAPTERS[0].id : "";
          for (const sec of chapterSections) {
            const rect = sec.getBoundingClientRect();
            if (rect.top <= 130) {
              activeId = sec.getAttribute("data-chapter-section");
            }
          }
          if (activeId) setActiveChapter(activeId);
        }

        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();

        backToTopBtn.addEventListener("click", function () {
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      })();
    </script>
  </body>
</html>
`;
}

const isCliEntry =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCliEntry) {
  const markdown = readFileSync(SOURCE_PATH, "utf8");
  const html = buildProjectGuideHtml(markdown);
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, html, "utf8");
  console.log(
    JSON.stringify({
      ok: true,
      source: "docs/PROJECT_CONTEXT.md",
      output: "docs/project-guide/index.html",
      sourceSha256: computeSourceHash(markdown),
      bytes: Buffer.byteLength(html, "utf8"),
    }),
  );
}
