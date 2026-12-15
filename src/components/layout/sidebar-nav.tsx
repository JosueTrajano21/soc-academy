"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  ChevronUp,
  ClipboardCheck,
  GitFork,
  GraduationCap,
  Home,
  LogOut,
  Map,
  Package,
  Settings,
  X,
} from "lucide-react";
import { signOutAction } from "@/features/auth/actions";
import { SocLogo } from "@/components/shared/soc-logo";
import {
  SIDEBAR_NAV_ITEMS,
  type NavIconKey,
} from "@/components/layout/navigation-config";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn, getUserInitials } from "@/lib/utils";

const ICON_MAP: Record<NavIconKey, typeof Home> = {
  home: Home,
  roadmap: Map,
  library: BookOpen,
  courses: GraduationCap,
  tracks: GitFork,
  assessments: ClipboardCheck,
  journal: BookMarked,
  resources: Package,
  settings: Settings,
};

export interface SidebarUser {
  displayName: string;
  roleTitle: string;
  email: string;
}

interface SidebarNavProps {
  user: SidebarUser;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function SidebarNav({ user, mobileOpen, onCloseMobile }: SidebarNavProps) {
  const pathname = usePathname();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
        onCloseMobile();
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onCloseMobile]);

  const initials = getUserInitials(user.displayName);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[var(--bg-sidebar)]">
      {/* Marca no topo */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-5">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <SocLogo />
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Fechar menu lateral"
          className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navegação principal */}
      <nav
        aria-label="Navegação principal"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const Icon = ICON_MAP[item.icon];
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={onCloseMobile}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "border border-[var(--border-accent)] bg-[var(--bg-surface-active)] text-[var(--accent-cyan)]"
                  : "border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]",
              )}
            >
              {isActive ? (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-[var(--accent-primary)]"
                />
              ) : null}
              <Icon
                aria-hidden="true"
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  isActive
                    ? "text-[var(--accent-cyan)]"
                    : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]",
                )}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Rodapé: Modo Escuro + Perfil do Usuário */}
      <div className="shrink-0 space-y-3 border-t border-[var(--border-subtle)] p-3">
        <ThemeToggle />

        <div ref={profileMenuRef} className="relative">
          {profileMenuOpen ? (
            <div
              role="menu"
              aria-label="Menu do perfil"
              className="absolute bottom-full left-0 right-0 z-30 mb-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2"
            >
              <div className="border-b border-[var(--border-subtle)] px-2.5 py-2">
                <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {user.displayName}
                </p>
                <p className="truncate text-[11px] text-[var(--text-muted)]">
                  {user.email}
                </p>
              </div>
              <div className="mt-1 space-y-1">
                <Link
                  href="/configuracoes"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onCloseMobile();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
                >
                  <Settings aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Configurações do perfil</span>
                </Link>
                <form action={signOutAction}>
                  <button
                    type="submit"
                    role="menuitem"
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--status-danger)] transition-colors hover:bg-[var(--status-danger-soft)]"
                  >
                    <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Encerrar sessão</span>
                  </button>
                </form>
              </div>
            </div>
          ) : null}

          <button
            type="button"
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            className="flex w-full items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-elevated)]"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] text-xs font-semibold text-[var(--text-primary)]"
            >
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {user.displayName}
              </p>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                {user.roleTitle}
              </p>
            </div>
            <ChevronUp
              aria-hidden="true"
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform",
                profileMenuOpen ? "rotate-180" : "rotate-0",
              )}
            />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Sidebar fixa no desktop */}
      <aside className="hidden w-[232px] shrink-0 border-r border-[var(--border-subtle)] lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">
        {sidebarContent}
      </aside>

      {/* Drawer em tablet e mobile */}
      {mobileOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu lateral de navegação"
          className="fixed inset-0 z-40 flex lg:hidden"
        >
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] border-r border-[var(--border-subtle)]">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
