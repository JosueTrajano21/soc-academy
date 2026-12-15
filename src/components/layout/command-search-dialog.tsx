"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lightbulb, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  EDITORIAL_SECURITY_TIPS,
  QUICK_RESOURCES,
  SIDEBAR_NAV_ITEMS,
} from "@/components/layout/navigation-config";

interface CommandSearchDialogProps {
  open: boolean;
  onClose: () => void;
}

interface SearchResultItem {
  id: string;
  group: "Navegação" | "Recursos Rápidos" | "Dicas Editoriais";
  title: string;
  subtitle: string;
  href?: string;
  tag?: string;
}

export function CommandSearchDialog({ open, onClose }: CommandSearchDialogProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const allItems = useMemo<SearchResultItem[]>(() => {
    const navItems: SearchResultItem[] = SIDEBAR_NAV_ITEMS.map((item) => ({
      id: `nav-${item.id}`,
      group: "Navegação",
      title: item.label,
      subtitle: item.description,
      href: item.href,
      tag: item.availability === "upcoming" ? item.targetPhase : "Disponível",
    }));

    const resourceItems: SearchResultItem[] = QUICK_RESOURCES.map((res) => ({
      id: `res-${res.id}`,
      group: "Recursos Rápidos",
      title: res.label,
      subtitle: res.summary,
      href: res.href,
      tag: "Recurso",
    }));

    const tipItems: SearchResultItem[] = EDITORIAL_SECURITY_TIPS.map((tip) => ({
      id: tip.id,
      group: "Dicas Editoriais",
      title: tip.category,
      subtitle: tip.text,
      href: "/",
      tag: "Editorial",
    }));

    return [...navItems, ...resourceItems, ...tipItems];
  }, []);

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return allItems.slice(0, 10);
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(normalized) ||
        item.subtitle.toLowerCase().includes(normalized) ||
        item.group.toLowerCase().includes(normalized),
    );
  }, [allItems, query]);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  function handleClose() {
    setQuery("");
    setSelectedIndex(0);
    onClose();
  }

  function handleSelect(item: SearchResultItem) {
    handleClose();
    if (item.href) {
      router.push(item.href);
    }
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
        filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((prev) =>
        filteredItems.length === 0
          ? 0
          : (prev - 1 + filteredItems.length) % filteredItems.length,
      );
      return;
    }

    if (event.key === "Enter" && filteredItems[selectedIndex]) {
      event.preventDefault();
      handleSelect(filteredItems[selectedIndex]);
    }
  }

  if (!open) return null;

  const activeIndex = selectedIndex < filteredItems.length ? selectedIndex : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pesquisa rápida da SOC Academy"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-20"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Buscar módulos, recursos rápidos ou dicas editoriais..."
            aria-label="Pesquisar na SOC Academy"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar pesquisa"
            className="rounded-md p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filteredItems.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Nenhum resultado encontrado
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Tente buscar por um módulo (ex.: Roadmap, Configurações) ou tema
                editorial.
              </p>
            </div>
          ) : (
            <ul role="listbox" className="space-y-1">
              {filteredItems.map((item, index) => {
                const isActive = index === activeIndex;
                return (
                  <li key={item.id} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={
                        isActive
                          ? "flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--border-accent)] bg-[var(--bg-surface-active)] px-3 py-2.5 text-left"
                          : "flex w-full items-center justify-between gap-3 rounded-lg border border-transparent px-3 py-2.5 text-left hover:bg-[var(--bg-surface-elevated)]"
                      }
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {item.group === "Dicas Editoriais" ? (
                            <Lightbulb
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 text-[var(--status-warning)]"
                            />
                          ) : null}
                          <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                            {item.title}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {item.group}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                          {item.subtitle}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {item.tag ? (
                          <Badge
                            variant={
                              item.tag === "Disponível"
                                ? "accent"
                                : item.tag === "Editorial"
                                  ? "warning"
                                  : "muted"
                            }
                          >
                            {item.tag}
                          </Badge>
                        ) : null}
                        <ArrowRight
                          aria-hidden="true"
                          className="h-3.5 w-3.5 text-[var(--text-muted)]"
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-2.5 text-[11px] text-[var(--text-muted)]">
          <span>
            Busca indexada de tópicos, conteúdos e biblioteca entrará nas Fases 5 e 6.
          </span>
          <span className="font-mono">Enter abrir · Esc fechar</span>
        </div>
      </div>
    </div>
  );
}
