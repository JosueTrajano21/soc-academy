import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export const metadata: Metadata = {
  title: "Biblioteca",
};

export const dynamic = "force-dynamic";

export default function LibraryPage() {
  return (
    <ModulePlaceholder
      title="Biblioteca"
      subtitle="Curadoria pessoal de documentações oficiais, cursos, vídeos, artigos, livros, ferramentas e laboratórios externos."
      phaseLabel="Fase 6"
      icon={<BookOpen aria-hidden="true" className="h-5 w-5" />}
      plannedCapabilities={[
        "Cadastro persistido de materiais com validação estrita de URLs (HTTP/HTTPS)",
        "Categorização oficial, pesquisa textual e filtros por categoria e tópico",
        "Associação N:N entre recursos externos e tópicos do roadmap",
        "Integração direta na pesquisa rápida Ctrl + K",
      ]}
    />
  );
}
