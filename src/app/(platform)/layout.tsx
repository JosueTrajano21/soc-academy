import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function PlatformLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { email, profile } = await requireAuthenticatedUser();

  return (
    <AppShell
      user={{
        displayName: profile.display_name,
        roleTitle: profile.role_title,
        email,
      }}
    >
      {children}
    </AppShell>
  );
}
