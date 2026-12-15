import type { Metadata } from "next";
import { Map } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export const metadata: Metadata = {
  title: "Roadmap",
};

export const dynamic = "force-dynamic";

export default function RoadmapPage() {
  return (
    <ModulePlaceholder
      title="Roadmap"
      subtitle="Núcleo de formação SOC N1 / Blue Team com módulos, tópicos, pré-requisitos e duas visualizações sincronizadas."
      phaseLabel="Fase 5"
      icon={<Map aria-hidden="true" className="h-5 w-5" />}
      plannedCapabilities={[
        "CRUD, ordenação e arquivamento lógico de roadmaps, módulos e tópicos",
        "Motor de pré-requisitos em DAG com prevenção de ciclos e desbloqueio automático",
        "Visualização guiada e visualização gráfica (React Flow) consumindo a mesma fonte",
        "Carga inicial estruturada dos 9 módulos e 39 tópicos validados na pesquisa",
      ]}
    />
  );
}
