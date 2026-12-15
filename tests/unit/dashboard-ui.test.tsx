// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import DashboardPage from "@/app/(platform)/page";
import { RoadmapPreviewCard } from "@/features/dashboard/components/roadmap-preview-card";

afterEach(() => {
  cleanup();
});

describe("DashboardPage (Referência visual oficial sem dados fictícios)", () => {
  it("renderiza todas as seções oficiais da referência sem dados fictícios", () => {
    render(<DashboardPage />);

    // Banner principal
    expect(screen.getByRole("heading", { name: "SOC Academy" })).toBeInTheDocument();
    expect(screen.getByText("Estude. Pratique. Evolua.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver Meu Roadmap/i })).toHaveAttribute(
      "href",
      "/roadmap",
    );

    // 4 indicadores sem valores fictícios da imagem de referência
    expect(screen.getByText("Roadmap")).toBeInTheDocument();
    expect(screen.getByText("Cursos")).toBeInTheDocument();
    expect(screen.getByText("Conquistas")).toBeInTheDocument();
    expect(screen.getByText("Tempo de Estudo")).toBeInTheDocument();
    expect(screen.getAllByText("Ainda não há dados").length).toBe(4);

    // Garantia explícita contra valores fictícios do mockup
    expect(screen.queryByText("85%")).not.toBeInTheDocument();
    expect(screen.queryByText("72%")).not.toBeInTheDocument();
    expect(screen.queryByText("62h")).not.toBeInTheDocument();
    expect(screen.queryByText("Estudante Dedicado")).not.toBeInTheDocument();
    expect(screen.queryByText("Pentest Básico")).not.toBeInTheDocument();

    // Blocos centrais, laterais e inferiores
    expect(screen.getByText("Meu Roadmap")).toBeInTheDocument();
    expect(screen.getByText("Atividades Recentes")).toBeInTheDocument();
    expect(screen.getByText("Dicas do Dia")).toBeInTheDocument();
    expect(screen.getByText("Próximos Passos")).toBeInTheDocument();
    expect(screen.getByText("Seu Progresso Geral")).toBeInTheDocument();
    expect(screen.getByText("Conquistas Recentes")).toBeInTheDocument();
    expect(screen.getByText("Recursos Rápidos")).toBeInTheDocument();
    expect(screen.getByText(/O conhecimento é a melhor defesa/i)).toBeInTheDocument();

    // Links de Recursos Rápidos
    expect(screen.getByRole("link", { name: "Documentação" })).toHaveAttribute(
      "href",
      "/recursos#documentacao",
    );
    expect(screen.getByRole("link", { name: "Links Úteis" })).toHaveAttribute(
      "href",
      "/recursos#links-uteis",
    );
    expect(screen.getByRole("link", { name: "Ferramentas" })).toHaveAttribute(
      "href",
      "/recursos#ferramentas",
    );
    expect(screen.getByRole("link", { name: "Comunidade" })).toHaveAttribute(
      "href",
      "/recursos#comunidade",
    );
  });

  it("alterna dicas editoriais reais no componente Dicas do Dia", () => {
    render(<DashboardPage />);
    expect(screen.getByText(/Triagem e Fontes:/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Ver próxima dica editorial/i }),
    );
    expect(screen.getByText(/Correlação de Logs:/i)).toBeInTheDocument();
  });

  it("renderiza estados estruturados do RoadmapPreviewCard quando integrado a dados futuros", () => {
    render(
      <RoadmapPreviewCard
        items={[
          {
            id: "m1",
            title: "Fundamentos de Segurança",
            status: "completed",
            progressPercent: 100,
          },
          {
            id: "m2",
            title: "Monitoramento e Logs",
            status: "in_progress",
            progressPercent: 40,
          },
          {
            id: "m3",
            title: "Resposta a Incidentes",
            status: "locked",
            progressPercent: 0,
          },
        ]}
      />,
    );

    expect(screen.getByText("Fundamentos de Segurança")).toBeInTheDocument();
    expect(screen.getByText("Em andamento · 40%")).toBeInTheDocument();
    expect(screen.getByText("Resposta a Incidentes")).toBeInTheDocument();
  });
});
