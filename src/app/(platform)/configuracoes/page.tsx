import type { Metadata } from "next";
import { ProfileSettingsForm } from "@/features/settings/components/profile-settings-form";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Configurações",
};

export const dynamic = "force-dynamic";

function formatUpdatedAt(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Indisponível";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(date);
}

export default async function SettingsPage() {
  const { email, profile } = await requireAuthenticatedUser();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Configurações
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Gerencie seu perfil, informações de exibição e controles de segurança da
          conta.
        </p>
      </div>

      <ProfileSettingsForm
        email={email}
        displayName={profile.display_name}
        roleTitle={profile.role_title}
        updatedAt={formatUpdatedAt(profile.updated_at)}
      />
    </div>
  );
}
