"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Compass,
  ExternalLink,
  FileText,
  FlaskConical,
  GraduationCap,
  Library,
  Loader2,
  Map as MapIcon,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SIDEBAR_NAV_ITEMS } from "@/components/layout/navigation-config";
import { normalizeSearchText } from "@/features/search/domain/search-engine";
import type {
  GlobalSearchCategory,
  GlobalSearchItemKind,
  GlobalSearchResponse,
  GlobalSearchResultItem,
} from "@/features/search/domain/types";

interface CommandSearchDialogProps {
  open: boolean;
  onClose: () => void;
}

const CATEGORY_TABS: readonly { id: GlobalSearchCategory; label: string }[] = [
  { id: "all", label: "Tudo" },
  { id: "topic", label: "Tópicos" },
  { id: "content", label: "Conteúdos" },
  { id: "resource", label: "Biblioteca" },
  { id: "course_track", label: "Cursos e Trilhas" },
  { id: "navigation", label: "Navegação" },
];

const KIND_ICON: Record<GlobalSearchItemKind, typeof Search> = {
  topic: MapIcon,
  content: BookOpen,
  lesson: FileText,
  assessment: ClipboardCheck,
  activity: FlaskConical,
  resource: Library,
  stage: GraduationCap,
  track: GraduationCap,
  navigation: Compass,
};

function buildLocalNavigationFallback(
  query: string,
  category: GlobalSearchCategory,
): GlobalSearchResultItem[] {
  if (category !== "all" && category !== "navigation") {
    return [];
  }

  const normalized = normalizeSearchText(query);
  return SIDEBAR_NAV_ITEMS.filter((item) => {
    if (!normalized) return true;
    const haystack = normalizeSearchText(`${item.label} ${item.description}`);
    return haystack.includes(normalized);
  }).map((item) => ({
    id: `nav-${item.id}`,
    kind: "navigation",
    category: "navigation",
    groupLabel: "Navegação",
    title: item.label,
    subtitle: item.description,
    href: item.href,
    external: false,
    badge: item.availability === "upcoming" ? item.targetPhase : "Disponível",
    badgeVariant: item.availability === "active" ? "accent" : "muted",
    score: 10,
  }));
}

export function CommandSearchDialog({ open, onClose }: CommandSearchDialogProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<GlobalSearchCategory>("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [response, setResponse] = useState<GlobalSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    const delayMs = query.trim().length === 0 ? 0 : 160;

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setFetchError(null);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (category !== "all") params.set("category", category);

        const res = await fetch(`/api/search?${params.toString()}`, {
          method: "GET",
          credentials: "same-origin",
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = (await res.json()) as GlobalSearchResponse;
        setResponse(data);
        setSelectedIndex(0);
      } catch (err) {
        if (controller.signal.aborted) return;
        setFetchError(
          err instanceof Error && err.message === "HTTP 401"
            ? "Sessão expirada. Faça login novamente para buscar nos dados da plataforma."
            : "Não foi possível consultar a busca indexada agora. Navegação local mantida.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, category]);

  const displayedItems = useMemo<GlobalSearchResultItem[]>(() => {
    if (response && response.query === query.trim() && response.category === category) {
      return response.results;
    }
    if (response && !fetchError) {
      return response.results;
    }
    return buildLocalNavigationFallback(query, category);
  }, [response, query, category, fetchError]);

  function handleClose() {
    setQuery("");
    setCategory("all");
    setSelectedIndex(0);
    setFetchError(null);
    onClose();
  }

  function handleSelect(item: GlobalSearchResultItem) {
    handleClose();
    if (item.external) {
      window.open(item.href, "_blank", "noopener,noreferrer");
      return;
    }
    router.push(item.href);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      handleClose();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((prev) =>
        displayedItems.length === 0 ? 0 : (prev + 1) % displayedItems.length,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((prev) =>
        displayedItems.length === 0
          ? 0
          : (prev - 1 + displayedItems.length) % displayedItems.length,
      );
      return;
    }

    if (event.key === "Enter" && displayedItems[selectedIndex]) {
      event.preventDefault();
      handleSelect(displayedItems[selectedIndex]);
    }
  }

  if (!open) return null;

  const activeIndex = selectedIndex < displayedItems.length ? selectedIndex : 0;
  const counts = response?.counts;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pesquisa rápida da SOC Academy"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-3 pt-12 sm:px-4 sm:pt-16"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]">
        {/* Campo de busca */}
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          {loading ? (
            <Loader2
              aria-hidden="true"
              className="h-4 w-4 shrink-0 animate-spin text-[var(--accent-cyan)]"
            />
          ) : (
            <Search
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
            />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Buscar tópicos, conteúdos publicados, recursos da biblioteca, cursos ou trilhas..."
            aria-label="Pesquisar na SOC Academy"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedIndex(0);
                inputRef.current?.focus();
              }}
              aria-label="Limpar busca"
              className="rounded-md px-1.5 py-0.5 text-[11px] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
            >
              Limpar
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar pesquisa"
            className="rounded-md p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filtros de categoria */}
        <div
          role="tablist"
          aria-label="Filtrar categoria da busca"
          className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-2"
        >
          {CATEGORY_TABS.map((tab) => {
            const isSelected = category === tab.id;
            const count = counts?.[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setCategory(tab.id);
                  setSelectedIndex(0);
                }}
                className={
                  isSelected
                    ? "inline-flex items-center gap-1.5 rounded-md border border-[var(--border-accent)] bg-[var(--accent-primary-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-cyan)]"
                    : "inline-flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
                }
              >
                <span>{tab.label}</span>
                {typeof count === "number" ? (
                  <span className="font-mono text-[10px] opacity-80">{count}</span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Resultados */}
        <div className="flex-1 overflow-y-auto p-2">
          {fetchError ? (
            <div className="mb-2 rounded-lg border border-[var(--status-warning)]/35 bg-[var(--status-warning-soft)] px-3 py-2 text-xs text-[var(--text-secondary)]">
              {fetchError}
            </div>
          ) : null}

          {!loading && displayedItems.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Nenhum resultado encontrado
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Tente termos como <span className="font-mono">F1.1</span>,{" "}
                <span className="font-mono">UEFI</span>,{" "}
                <span className="font-mono">Base64</span>,{" "}
                <span className="font-mono">Docker</span>,{" "}
                <span className="font-mono">LSASS</span> ou{" "}
                <span className="font-mono">Wazuh</span>.
              </p>
            </div>
          ) : (
            <ul role="listbox" aria-label="Resultados da busca" className="space-y-1">
              {displayedItems.map((item, index) => {
                const isActive = index === activeIndex;
                const Icon = KIND_ICON[item.kind];
                return (
                  <li key={item.id} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={
                        isActive
                          ? "flex w-full items-start justify-between gap-3 rounded-lg border border-[var(--border-accent)] bg-[var(--bg-surface-active)] px-3 py-2.5 text-left"
                          : "flex w-full items-start justify-between gap-3 rounded-lg border border-transparent px-3 py-2.5 text-left hover:bg-[var(--bg-surface-elevated)]"
                      }
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <Icon
                          aria-hidden="true"
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-cyan)]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                              {item.title}
                            </span>
                            <span className="text-[11px] text-[var(--text-muted)]">
                              {item.groupLabel}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {item.snippet ?? item.subtitle}
                          </p>
                          {item.meta ? (
                            <p className="mt-1 truncate font-mono text-[11px] text-[var(--text-muted)]">
                              {item.meta}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 pt-0.5">
                        {item.badge ? (
                          <Badge variant={item.badgeVariant ?? "muted"}>
                            {item.badge}
                          </Badge>
                        ) : null}
                        {item.external ? (
                          <ExternalLink
                            aria-hidden="true"
                            className="h-3.5 w-3.5 text-[var(--text-muted)]"
                          />
                        ) : (
                          <ArrowRight
                            aria-hidden="true"
                            className="h-3.5 w-3.5 text-[var(--text-muted)]"
                          />
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Rodapé */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-2.5 text-[11px] text-[var(--text-muted)]">
          <span>
            {response
              ? query.trim()
                ? `${response.total} resultado(s) em tópicos, conteúdos, biblioteca e trilhas`
                : `Acesso rápido autenticado · ${response.counts.content} conteúdo(s) publicado(s)`
              : "Busca global autenticada na SOC Academy"}
          </span>
          <span className="font-mono">↑↓ navegar · Enter abrir · Esc fechar</span>
        </div>
      </div>
    </div>
  );
}
