import { signOutAction } from "@/features/auth/actions";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getPublicEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function PlatformHomePage() {
  const { appName } = getPublicEnv();
  const { email, profile } = await requireAuthenticatedUser();

  const statusItems = [
    {
      label: "Usuário autenticado",
      value: `${profile.display_name} (${email})`,
    },
    {
      label: "Função / Perfil",
      value: profile.role_title,
    },
    {
      label: "Marco concluído",
      value: "v0.1.0 — Fase 3 (Supabase dedicado, RLS e Auth SSR)",
    },
    {
      label: "Próxima etapa",
      value: "Fase 4 — Design System e Layout Oficial",
    },
  ] as const;

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent-primary-soft)] font-mono text-sm font-semibold text-[#60a5fa]"
            >
              SA
            </span>
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
                Sessão Privada Ativa
              </p>
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {appName}
              </h1>
            </div>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-hover)]"
            >
              Encerrar sessão
            </button>
          </form>
        </div>

        <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Autenticação SSR via Supabase Auth, proteção de rotas em servidor e isolamento
          por Row Level Security (RLS) ativos sobre o banco dedicado{" "}
          <span className="font-mono text-[var(--text-primary)]">soc-academy</span>. O
          layout completo do dashboard oficial e os módulos funcionais serão construídos
          a partir da Fase 4.
        </p>

        <dl className="mt-8 grid gap-4 sm:grid-cols-2">
          {statusItems.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4"
            >
              <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                {item.label}
              </dt>
              <dd className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5 text-xs text-[var(--text-muted)]">
          <span>Dados de perfil carregados com RLS em public.profiles.</span>
          <span className="font-mono text-[var(--status-success)]">
            Proteção em borda + servidor + banco ativa
          </span>
        </div>
      </section>
    </main>
  );
}
