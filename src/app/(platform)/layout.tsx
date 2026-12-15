import type { ReactNode } from "react";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function PlatformLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  await requireAuthenticatedUser();

  return <>{children}</>;
}
