import type { Metadata } from "next";
import { UpdatePasswordForm } from "@/features/auth/components/update-password-form";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Definir Nova Senha",
};

export const dynamic = "force-dynamic";

export default async function UpdatePasswordPage() {
  await requireAuthenticatedUser();

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <UpdatePasswordForm />
    </main>
  );
}
