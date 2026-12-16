"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BarChart3, Bell, Menu, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TopBarProps {
  onOpenMobileNav: () => void;
  onOpenSearch: () => void;
}

export function TopBar({ onOpenMobileNav, onOpenSearch }: TopBarProps) {
  const [openPopover, setOpenPopover] = useState<"notifications" | "status" | null>(
    null,
  );
  const actionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (actionsRef.current && !actionsRef.current.contains(event.target as Node)) {
        setOpenPopover(null);
      }
    }

    function handleEsc(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenPopover(null);
      }
    }

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-topbar)]/95 px-4 backdrop-blur-xs sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Abrir menu lateral"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Abrir pesquisa rápida (Ctrl + K)"
          className="flex h-10 w-full max-w-md items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-left text-sm text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]"
        >
          <Search aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span className="truncate">Buscar tópicos, conteúdos, biblioteca...</span>
          <kbd className="ml-auto hidden shrink-0 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] sm:inline-block">
            Ctrl + K
          </kbd>
        </button>
      </div>

      <div ref={actionsRef} className="relative flex items-center gap-2">
        <button
          type="button"
          aria-label="Notificações"
          aria-expanded={openPopover === "notifications"}
          onClick={() =>
            setOpenPopover((prev) =>
              prev === "notifications" ? null : "notifications",
            )
          }
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-[var(--text-secondary)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
        >
          <Bell className="h-4 w-4" />
        </button>

        <button
          type="button"
          aria-label="Indicadores e acesso rápido"
          aria-expanded={openPopover === "status"}
          onClick={() =>
            setOpenPopover((prev) => (prev === "status" ? null : "status"))
          }
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-[var(--text-secondary)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
        >
          <BarChart3 className="h-4 w-4" />
        </button>

        {openPopover === "notifications" ? (
          <div
            role="region"
            aria-label="Central de notificações"
            className="absolute right-0 top-full z-30 mt-2 w-72 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4"
          >
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Notificações
              </p>
              <Badge variant="muted">0 pendentes</Badge>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Nenhuma notificação registrada no momento. Alertas reais de avaliações e
              atividades aparecerão aqui conforme os módulos forem ativados.
            </p>
          </div>
        ) : null}

        {openPopover === "status" ? (
          <div
            role="region"
            aria-label="Resumo rápido da plataforma"
            className="absolute right-0 top-full z-30 mt-2 w-72 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4"
          >
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Acesso Rápido
              </p>
              <Badge variant="accent">v0.5.0</Badge>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Acesse diretamente o Roadmap progressivo (7 etapas), os conteúdos
              publicados em Cursos ou as referências oficiais na Biblioteca.
            </p>
            <div className="mt-3 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
              <Link
                href="/roadmap"
                onClick={() => setOpenPopover(null)}
                className="flex-1 rounded-lg bg-[var(--bg-surface-elevated)] px-2.5 py-1.5 text-center text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
              >
                Roadmap
              </Link>
              <Link
                href="/cursos"
                onClick={() => setOpenPopover(null)}
                className="flex-1 rounded-lg bg-[var(--bg-surface-elevated)] px-2.5 py-1.5 text-center text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
              >
                Cursos
              </Link>
              <Link
                href="/biblioteca"
                onClick={() => setOpenPopover(null)}
                className="flex-1 rounded-lg bg-[var(--bg-surface-elevated)] px-2.5 py-1.5 text-center text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
              >
                Biblioteca
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
