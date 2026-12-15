"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CommandSearchDialog } from "@/components/layout/command-search-dialog";
import { SidebarNav, type SidebarUser } from "@/components/layout/sidebar-nav";
import { TopBar } from "@/components/layout/top-bar";

interface AppShellProps {
  user: SidebarUser;
  children: ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <SidebarNav
        user={user}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-[232px]">
        <TopBar
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
        />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 lg:px-7">
          {children}
        </main>
      </div>

      <CommandSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
