"use client";

import { useActionState, useState } from "react";
import {
  requestPasswordResetAction,
  signInAction,
  type AuthActionState,
} from "@/features/auth/actions";

const INITIAL_STATE: AuthActionState = { status: "idle" };

interface LoginFormProps {
  callbackError?: string;
}

export function LoginForm({ callbackError }: LoginFormProps) {
  const [mode, setMode] = useState<"signin" | "recovery">("signin");
  const [signInState, signInFormAction, signInPending] = useActionState(
    signInAction,
    INITIAL_STATE,
  );
  const [recoveryState, recoveryFormAction, recoveryPending] = useActionState(
    requestPasswordResetAction,
    INITIAL_STATE,
  );

  const activeState = mode === "signin" ? signInState : recoveryState;
  const isPending = mode === "signin" ? signInPending : recoveryPending;

  return (
    <div className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
      <div className="mb-6 flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent-primary-soft)] font-mono text-sm font-semibold text-[#60a5fa]"
        >
          SA
        </span>
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
            Acesso Privado
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            SOC Academy
          </h1>
        </div>
      </div>

      {callbackError ? (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-soft)] px-4 py-3 text-sm text-[#fca5a5]"
        >
          {callbackError}
        </div>
      ) : null}

      {activeState.status !== "idle" && activeState.message ? (
        <div
          role={activeState.status === "error" ? "alert" : "status"}
          className={
            activeState.status === "error"
              ? "mb-5 rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-soft)] px-4 py-3 text-sm text-[#fca5a5]"
              : "mb-5 rounded-lg border border-[var(--status-success)]/40 bg-[var(--status-success-soft)] px-4 py-3 text-sm text-[#6ee7b7]"
          }
        >
          {activeState.message}
        </div>
      ) : null}

      {mode === "signin" ? (
        <form action={signInFormAction} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
            >
              E-mail autorizado
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="seu-email@dominio.com"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Senha
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••••••"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Validando acesso..." : "Entrar na plataforma"}
          </button>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setMode("recovery")}
              className="text-xs text-[var(--text-secondary)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:underline"
            >
              Primeiro acesso ou esqueceu a senha? Definir por e-mail
            </button>
          </div>
        </form>
      ) : (
        <form action={recoveryFormAction} className="space-y-4">
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Informe o e-mail autorizado para receber um link seguro de definição ou
            redefinição de senha diretamente pelo Supabase Auth.
          </p>

          <div>
            <label
              htmlFor="recovery-email"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
            >
              E-mail autorizado
            </label>
            <input
              id="recovery-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="seu-email@dominio.com"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Enviando link seguro..." : "Enviar link por e-mail"}
          </button>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className="text-xs text-[var(--text-secondary)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:underline"
            >
              Voltar para o login com senha
            </button>
          </div>
        </form>
      )}

      <p className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-muted)]">
        Plataforma de uso individual. Cadastros públicos estão desabilitados.
      </p>
    </div>
  );
}
