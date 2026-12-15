import type { Metadata } from "next";
import { GraduationCap } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export const metadata: Metadata = {
  title: "Cursos",
};

export const dynamic = "force-dynamic";

export default function CoursesPage() {
  return (
    <ModulePlaceholder
      title="Cursos e Conteúdos de Estudo"
      subtitle="Páginas de estudo por tópico estruturadas nos 12 blocos educacionais oficiais, com edição em Markdown seguro."
      phaseLabel="Fase 6"
      icon={<GraduationCap aria-hidden="true" className="h-5 w-5" />}
      plannedCapabilities={[
        "Estrutura de 12 blocos (objetivo, teoria, conceitos, cenários SOC, comandos e critérios)",
        "Editor interno em Markdown com preview seguro contra XSS e blocos de código",
        "Validação qualitativa via 1 tópico piloto completo antes de escalar os 39 tópicos",
        "Versionamento de conteúdo preservando integralmente o histórico de aprendizagem",
      ]}
    />
  );
}
