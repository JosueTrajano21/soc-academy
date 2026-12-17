"use client";

import { isValidElement, useEffect, useState, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Info,
  Lightbulb,
  Maximize2,
  ShieldAlert,
  X,
} from "lucide-react";
import { sanitizeMarkdownHref, slugifyHeading } from "@/features/study/domain/markdown";
import { sanitizeMarkdownImageSrc } from "@/features/study/domain/lessons";

function extractPlainText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractPlainText).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractPlainText(node.props.children);
  }
  return "";
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const label =
    language === "powershell"
      ? "PowerShell"
      : language === "bash" || language === "sh"
        ? "Linux / Bash"
        : language === "text" || !language
          ? "Telemetria / Log"
          : language.toUpperCase();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <div className="my-5 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#070d19]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2">
        <span className="font-mono text-[11px] font-medium text-[var(--accent-cyan)]">
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copiar bloco ${label}`}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          {copied ? (
            <>
              <Check
                aria-hidden="true"
                className="h-3 w-3 text-[var(--status-success)]"
              />
              <span>Copiado</span>
            </>
          ) : (
            <>
              <Copy aria-hidden="true" className="h-3 w-3" />
              <span>Copiar</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#dbeafe]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function LessonFigure({
  src,
  alt,
  title,
}: {
  src: string;
  alt: string;
  title?: string;
}) {
  const [zoomed, setZoomed] = useState(false);
  const caption = title?.trim() || alt.trim();
  const isSvg = src.toLowerCase().endsWith(".svg");

  useEffect(() => {
    if (!zoomed) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setZoomed(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomed]);

  return (
    <>
      <figure className="my-6 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#070d19]">
        <div className="relative bg-[#070d19] p-2 sm:p-3">
          <button
            type="button"
            onClick={() => setZoomed(true)}
            aria-label={`Ampliar figura: ${alt || "recurso visual"}`}
            className="group relative block w-full cursor-zoom-in overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-cyan)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              loading="lazy"
              className={`mx-auto w-full rounded-lg object-contain ${
                isSvg ? "max-h-[540px]" : "max-h-[440px]"
              }`}
            />
            <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[#070c16]/90 px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] opacity-85 transition-opacity group-hover:opacity-100">
              <Maximize2
                aria-hidden="true"
                className="h-3 w-3 text-[var(--accent-cyan)]"
              />
              <span>Ampliar</span>
            </span>
          </button>
        </div>
        {caption ? (
          <figcaption className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {caption}
          </figcaption>
        ) : null}
      </figure>

      {zoomed ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={caption || "Visualização ampliada da figura"}
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-8"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[#070d19]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2.5">
              <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                {caption || alt}
              </p>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                aria-label="Fechar visualização ampliada"
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Fechar</span>
              </button>
            </div>
            <div className="overflow-auto p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={alt}
                className="mx-auto max-h-[78vh] w-auto max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

type CalloutKind = "NOTE" | "TIP" | "IMPORTANT" | "WARNING";

const CALLOUT_META: Record<
  CalloutKind,
  {
    title: string;
    icon: typeof Info;
    containerClass: string;
    iconClass: string;
  }
> = {
  NOTE: {
    title: "Nota técnica",
    icon: Info,
    containerClass: "border-[var(--border-accent)] bg-[var(--accent-primary-soft)]",
    iconClass: "text-[var(--accent-cyan)]",
  },
  TIP: {
    title: "Dica operacional SOC",
    icon: Lightbulb,
    containerClass: "border-[var(--status-success)]/35 bg-[var(--status-success-soft)]",
    iconClass: "text-[var(--status-success)]",
  },
  IMPORTANT: {
    title: "Conceito fundamental",
    icon: ShieldAlert,
    containerClass: "border-[var(--border-accent)] bg-[var(--bg-surface-active)]",
    iconClass: "text-[var(--accent-cyan)]",
  },
  WARNING: {
    title: "Ponto de atenção",
    icon: AlertTriangle,
    containerClass: "border-[var(--status-warning)]/35 bg-[var(--status-warning-soft)]",
    iconClass: "text-[var(--status-warning)]",
  },
};

function detectCallout(children: ReactNode): {
  kind: CalloutKind | null;
} {
  const fullText = extractPlainText(children).trim();
  const match = fullText.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING)\]\s*/);
  if (!match) return { kind: null };
  return { kind: match[1] as CalloutKind };
}

interface SafeMarkdownRendererProps {
  markdown: string;
}

export function SafeMarkdownRenderer({ markdown }: SafeMarkdownRendererProps) {
  const usedHeadingIds = new Map<string, number>();

  const nextHeadingId = (children: ReactNode): string => {
    const text = extractPlainText(children).trim();
    const baseId = slugifyHeading(text);
    const seen = usedHeadingIds.get(baseId) ?? 0;
    usedHeadingIds.set(baseId, seen + 1);
    return seen === 0 ? baseId : `${baseId}-${seen + 1}`;
  };

  const components: Components = {
    h2: ({ children }) => {
      const id = nextHeadingId(children);
      return (
        <h2
          id={id}
          className="mt-9 scroll-mt-24 border-b border-[var(--border-subtle)] pb-2 text-lg font-semibold tracking-tight text-[var(--text-primary)] first:mt-0 sm:text-xl"
        >
          {children}
        </h2>
      );
    },
    h3: ({ children }) => {
      const id = nextHeadingId(children);
      return (
        <h3
          id={id}
          className="mt-6 scroll-mt-24 text-base font-semibold tracking-tight text-[var(--text-primary)]"
        >
          {children}
        </h3>
      );
    },
    h4: ({ children }) => (
      <h4 className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
        {children}
      </h4>
    ),
    p: ({ node, children }) => {
      // Unwrap standalone image paragraphs so <figure> is never nested inside <p>
      const hastChildren = node?.children ?? [];
      if (
        hastChildren.length === 1 &&
        hastChildren[0]?.type === "element" &&
        hastChildren[0].tagName === "img"
      ) {
        return <>{children}</>;
      }

      const raw = extractPlainText(children).trim();
      if (/^\[!(NOTE|TIP|IMPORTANT|WARNING)\]/.test(raw)) {
        const cleaned = raw.replace(/^\[!(NOTE|TIP|IMPORTANT|WARNING)\]\s*/, "");
        if (!cleaned) return null;
      }
      return (
        <p className="my-3.5 text-[15px] leading-7 text-[var(--text-secondary)]">
          {children}
        </p>
      );
    },
    img: ({ src, alt, title }) => {
      const safeSrc = sanitizeMarkdownImageSrc(
        typeof src === "string" ? src : undefined,
      );
      if (!safeSrc) {
        return alt ? (
          <span className="text-xs italic text-[var(--text-muted)]">[{alt}]</span>
        ) : null;
      }
      return (
        <LessonFigure
          src={safeSrc}
          alt={typeof alt === "string" ? alt : ""}
          title={typeof title === "string" ? title : undefined}
        />
      );
    },
    strong: ({ children }) => (
      <strong className="font-semibold text-[var(--text-primary)]">{children}</strong>
    ),
    ul: ({ children }) => (
      <ul className="my-3.5 list-disc space-y-2 pl-5 text-[15px] leading-7 text-[var(--text-secondary)]">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="my-3.5 list-decimal space-y-2 pl-5 text-[15px] leading-7 text-[var(--text-secondary)]">
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="pl-1">{children}</li>,
    hr: () => <hr className="my-7 border-[var(--border-subtle)]" />,
    blockquote: ({ children }) => {
      const { kind } = detectCallout(children);
      if (kind) {
        const meta = CALLOUT_META[kind];
        const Icon = meta.icon;
        const plain = extractPlainText(children)
          .trim()
          .replace(/^\[!(NOTE|TIP|IMPORTANT|WARNING)\]\s*/, "");

        return (
          <aside
            aria-label={meta.title}
            className={`my-5 flex items-start gap-3 rounded-xl border p-4 ${meta.containerClass}`}
          >
            <Icon
              aria-hidden="true"
              className={`mt-0.5 h-4 w-4 shrink-0 ${meta.iconClass}`}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                {meta.title}
              </p>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {plain}
              </p>
            </div>
          </aside>
        );
      }

      return (
        <blockquote className="my-5 rounded-r-lg border-l-2 border-[var(--accent-primary)] bg-[var(--bg-surface-elevated)] px-4 py-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {children}
        </blockquote>
      );
    },
    table: ({ children }) => (
      <div className="my-5 overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
        <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
        {children}
      </thead>
    ),
    tbody: ({ children }) => (
      <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {children}
      </tbody>
    ),
    tr: ({ children }) => (
      <tr className="transition-colors hover:bg-[var(--bg-surface-hover)]/40">
        {children}
      </tr>
    ),
    th: ({ children }) => <th className="px-3.5 py-2.5 align-top">{children}</th>,
    td: ({ children }) => (
      <td className="px-3.5 py-2.5 align-top leading-relaxed text-[var(--text-secondary)]">
        {children}
      </td>
    ),
    pre: ({ children }) => {
      if (isValidElement<{ className?: string; children?: ReactNode }>(children)) {
        const className = children.props.className ?? "";
        const match = className.match(/language-([a-z0-9_-]+)/i);
        const language = match?.[1] ?? "text";
        const code = extractPlainText(children.props.children).replace(/\n$/, "");
        return <CodeBlock language={language} code={code} />;
      }
      return (
        <pre className="my-5 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[#070d19] p-4 font-mono text-xs text-[#dbeafe]">
          {children}
        </pre>
      );
    },
    code: ({ className, children }) => {
      if (className?.includes("language-")) {
        return <code className={className}>{children}</code>;
      }
      return (
        <code className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-1.5 py-0.5 font-mono text-[0.85em] text-[var(--accent-cyan)]">
          {children}
        </code>
      );
    },
    a: ({ href, children }) => {
      const safeHref = sanitizeMarkdownHref(href);
      if (!safeHref) {
        return <span className="text-[var(--text-muted)]">{children}</span>;
      }

      const isExternal =
        safeHref.startsWith("http://") || safeHref.startsWith("https://");

      if (isExternal) {
        return (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--accent-cyan)] underline decoration-[var(--border-accent)] underline-offset-4 transition-colors hover:text-[var(--accent-primary)]"
          >
            <span>{children}</span>
            <ExternalLink aria-hidden="true" className="h-3 w-3 shrink-0" />
          </a>
        );
      }

      return (
        <a
          href={safeHref}
          className="font-medium text-[var(--accent-cyan)] underline decoration-[var(--border-accent)] underline-offset-4 hover:text-[var(--accent-primary)]"
        >
          {children}
        </a>
      );
    },
  };

  return (
    <div className="soc-editorial-prose min-w-0 break-words">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
