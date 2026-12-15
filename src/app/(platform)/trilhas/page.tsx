import type { Metadata } from "next";
import { GitFork } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export const metadata: Metadata = {
  title: "Trilhas",
};

export const dynamic = "force-dynamic";

export default function TracksPage() {
  return (
    <ModulePlaceholder
      title="Trilhas de Formação"
      subtitle="Gerenciamento de trilhas principais e futuras especializações (SOC N1, Blue Team N2 e preparação para certificações)."
      phaseLabel="Fase 5"
      icon={<GitFork aria-hidden="true" className="h-5 w-5" />}
      plannedCapabilities={[
        "Trilha Principal MVP: Formação Analista de SOC N1 & Blue Team Júnior",
        "Suporte a múltiplas trilhas com definição de trilha ativa principal",
        "Arquivamento lógico sem perda de histórico",
        "Progresso sincronizado automaticamente com módulos e tópicos ativos",
      ]}
    />
  );
}
