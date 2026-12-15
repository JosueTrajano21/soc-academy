"use client";

import { useActionState } from "react";
import { updatePasswordAction, type AuthActionState } from "@/features/auth/actions";

const INITIAL_STATE: AuthActionState = { status: "idle" };

export function UpdatePasswordForm() {
  const [state, formAction, isPending] = useActionState(
    updatePasswordAction,
    INITIAL_STATE,
  );

  return (
    <div className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
      <div className="mb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
          Segurança da Conta
        </p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Definir nova senha
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          Use no mínimo 10 caracteres combinando letras maiúsculas, minúsculas e
          números.
        </p>
      </div>

      {state.status === "error" && state.message ? (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-soft)] px-4 py-3 text-sm text-[#fca5a5]"
        >
          {state.message}
        </div>
      ) : null}

      <form action={formAction} className="space-y-4">
        <div>
          <label
            htmlFor="new-password"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
          >
            Nova senha
          </label>
          <input
            id="new-password"
            name="password"
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="confirm-password"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
          >
            Confirmar nova senha
          </label>
          <input
            id="confirm-password"
            name="confirmPassword"
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Salvando senha..." : "Salvar nova senha"}
        </button>
      </form>
    </div>
  );
}
