import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Acesso Privado",
};

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

const ERROR_MESSAGES: Record<string, string> = {
  auth_callback:
    "O link de autenticação é inválido ou expirou. Solicite um novo acesso.",
  auth_confirm:
    "Não foi possível confirmar o link de verificação. Solicite um novo envio.",
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const callbackError = params.error ? ERROR_MESSAGES[params.error] : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <LoginForm callbackError={callbackError} />
    </main>
  );
}
