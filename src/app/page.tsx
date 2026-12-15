import { getPublicEnv } from "@/lib/env";

const FOUNDATION_STATUS = [
  {
    label: "Fase atual",
    value: "Fase 2 — GitHub, CI/CD e qualidade",
  },
  {
    label: "Versão de base",
    value: "0.1.0-alpha.2",
  },
  {
    label: "Modo de acesso",
    value: "Privado (autenticação prevista na Fase 3)",
  },
  {
    label: "Próxima etapa",
    value: "Fase 3 — Supabase dedicado e autenticação SSR",
  },
] as const;

export default function HomePage() {
  const { appName } = getPublicEnv();

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
        <div className="mb-6 flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent-primary-soft)] font-mono text-sm font-semibold text-[#60a5fa]"
          >
            SA
          </span>
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
              Plataforma Privada de Cibersegurança Defensiva
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              {appName}
            </h1>
          </div>
        </div>

        <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Base técnica inicializada conforme o Documento Mestre de Engenharia de
          Software v1.0. Nenhum dado fictício ou módulo não implementado é exibido nesta
          etapa; os módulos de autenticação, dashboard oficial, roadmaps, estudos,
          biblioteca, laboratórios, avaliações e diário serão integrados
          incrementalmente nas próximas fases aprovadas.
        </p>

        <dl className="mt-8 grid gap-4 sm:grid-cols-2">
          {FOUNDATION_STATUS.map((item) => (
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
          <span>Identidade visual Dark Mode aplicada via tokens semânticos.</span>
          <span className="font-mono text-[var(--status-success)]">
            GET /api/health disponível
          </span>
        </div>
      </section>
    </main>
  );
}
