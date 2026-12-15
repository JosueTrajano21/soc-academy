import type { Metadata } from "next";
import { ClipboardCheck } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export const metadata: Metadata = {
  title: "Avaliações",
};

export const dynamic = "force-dynamic";

export default function AssessmentsPage() {
  return (
    <ModulePlaceholder
      title="Avaliações e Laboratórios"
      subtitle="Verificação objetiva de aprendizagem (múltipla escolha e V/F), atividades práticas e roteiros de laboratórios SOC."
      phaseLabel="Fase 7"
      icon={<ClipboardCheck aria-hidden="true" className="h-5 w-5" />}
      plannedCapabilities={[
        "Questões objetivas com correção estritamente no servidor e explicação pós-entrega",
        "Nota mínima configurável por avaliação (padrão 70%) e histórico imutável de tentativas",
        "Atividades práticas e laboratórios com entrega de evidências em Storage privado",
        "Integração automática aos critérios obrigatórios de conclusão de cada tópico",
      ]}
    />
  );
}
