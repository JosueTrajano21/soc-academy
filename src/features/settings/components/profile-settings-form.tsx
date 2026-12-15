"use client";

import { useActionState } from "react";
import Link from "next/link";
import { KeyRound, LogOut, Save, ShieldCheck } from "lucide-react";
import { signOutAction } from "@/features/auth/actions";
import {
  updateProfileAction,
  type UpdateProfileState,
} from "@/features/settings/actions";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormField, Input } from "@/components/ui/input";

const INITIAL_STATE: UpdateProfileState = { status: "idle" };

interface ProfileSettingsFormProps {
  email: string;
  displayName: string;
  roleTitle: string;
  updatedAt: string;
}

export function ProfileSettingsForm({
  email,
  displayName,
  roleTitle,
  updatedAt,
}: ProfileSettingsFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    INITIAL_STATE,
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.9fr)]">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Perfil do Usuário</CardTitle>
            <CardDescription className="mt-0.5">
              Dados persistidos em public.profiles com validação no servidor e
              isolamento por RLS.
            </CardDescription>
          </div>
          <Badge variant="accent">Conta Única</Badge>
        </CardHeader>

        <CardContent>
          <form action={formAction} className="space-y-4">
            {state.status === "success" && state.message ? (
              <Alert variant="success" title="Alterações salvas">
                {state.message}
              </Alert>
            ) : null}

            {state.status === "error" && state.message ? (
              <Alert variant="error" title="Não foi possível salvar">
                {state.message}
              </Alert>
            ) : null}

            <FormField
              id="profile-email"
              label="E-mail da conta"
              description="O e-mail autorizado é gerenciado pelo Supabase Auth e não pode ser alterado neste formulário."
            >
              <Input id="profile-email" type="email" value={email} disabled readOnly />
            </FormField>

            <FormField
              id="displayName"
              label="Nome de exibição"
              description="Exibido na barra lateral e no cabeçalho do seu perfil."
              error={state.fieldErrors?.displayName}
            >
              <Input
                id="displayName"
                name="displayName"
                type="text"
                required
                minLength={2}
                maxLength={80}
                defaultValue={displayName}
                hasError={Boolean(state.fieldErrors?.displayName)}
                aria-invalid={Boolean(state.fieldErrors?.displayName)}
                aria-describedby={
                  state.fieldErrors?.displayName
                    ? "displayName-error"
                    : "displayName-description"
                }
              />
            </FormField>

            <FormField
              id="roleTitle"
              label="Cargo ou título"
              description="Ex.: Analista SOC em Formação, Blue Team Júnior, Estudante de Cibersegurança."
              error={state.fieldErrors?.roleTitle}
            >
              <Input
                id="roleTitle"
                name="roleTitle"
                type="text"
                required
                minLength={2}
                maxLength={80}
                defaultValue={roleTitle}
                hasError={Boolean(state.fieldErrors?.roleTitle)}
                aria-invalid={Boolean(state.fieldErrors?.roleTitle)}
                aria-describedby={
                  state.fieldErrors?.roleTitle
                    ? "roleTitle-error"
                    : "roleTitle-description"
                }
              />
            </FormField>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <span className="text-xs text-[var(--text-muted)]">
                Última atualização: {updatedAt}
              </span>
              <Button type="submit" disabled={isPending}>
                <Save aria-hidden="true" className="h-4 w-4" />
                <span>{isPending ? "Salvando alterações..." : "Salvar perfil"}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck
                  aria-hidden="true"
                  className="h-4 w-4 text-[var(--status-success)]"
                />
                <span>Segurança da Conta</span>
              </CardTitle>
              <CardDescription className="mt-0.5">
                Acesso privado protegido por Supabase Auth, Proxy SSR e RLS.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 text-xs text-[var(--text-secondary)]">
              <p className="font-medium text-[var(--text-primary)]">
                Política de acesso ativa
              </p>
              <p className="mt-1 leading-relaxed">
                Somente o proprietário autenticado pode ler ou alterar este perfil.
                Login anônimo está desabilitado e cadastros não autorizados são
                rejeitados no banco.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Link
                href="/auth/update-password"
                className={buttonClasses({
                  variant: "secondary",
                  size: "md",
                  className: "w-full justify-start",
                })}
              >
                <KeyRound aria-hidden="true" className="h-4 w-4" />
                <span>Alterar senha da conta</span>
              </Link>

              <form action={signOutAction}>
                <Button
                  type="submit"
                  variant="danger"
                  size="md"
                  className="w-full justify-start"
                >
                  <LogOut aria-hidden="true" className="h-4 w-4" />
                  <span>Encerrar sessão</span>
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
