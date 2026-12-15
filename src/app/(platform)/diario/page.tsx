import type { Metadata } from "next";
import { BookMarked } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export const metadata: Metadata = {
  title: "Diário de Estudos",
};

export const dynamic = "force-dynamic";

export default function JournalPage() {
  return (
    <ModulePlaceholder
      title="Diário de Estudos"
      subtitle="Registro contínuo de sessões de estudo, carga horária, dificuldades técnicas e próximos passos."
      phaseLabel="Fase 8"
      icon={<BookMarked aria-hidden="true" className="h-5 w-5" />}
      plannedCapabilities={[
        "Registro de data, duração, trilha/módulo/tópico, conteúdo estudado e atividades",
        "Acompanhamento de dificuldades encontradas e próximos passos reais",
        "Consulta histórica com filtros por período e trilha",
        "Alimentação real do Tempo de Estudo e Atividades Recentes no Dashboard",
      ]}
    />
  );
}
