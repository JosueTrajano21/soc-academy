// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DashboardContent } from "@/features/dashboard/components/dashboard-content";
import { RoadmapPreviewCard } from "@/features/dashboard/components/roadmap-preview-card";
import { buildRoadmapViewModel } from "@/features/roadmaps/domain/progress";

afterEach(() => {
  cleanup();
});

const USER_ID = "00000000-0000-4000-8000-000000000001";
const ROADMAP_ID = "00000000-0000-4000-8000-000000000010";
const NOW = "2026-12-15T05:00:00.000Z";

function createRoadmapFixture() {
  return buildRoadmapViewModel({
    roadmap: {
      id: ROADMAP_ID,
      user_id: USER_ID,
      slug: "formacao-soc-n1-blue-team-junior",
      title: "Formação Analista de SOC N1 e Blue Team Júnior",
      description: "Trilha oficial SOC N1.",
      status: "active",
      is_primary: true,
      sort_order: 1,
      archived_at: null,
      created_at: NOW,
      updated_at: NOW,
    },
    modules: [
      {
        id: "m1",
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        code: "M01",
        title: "Sistemas Operacionais e Ambiente Corporativo",
        description: "",
        practical_focus: "",
        sort_order: 1,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
      {
        id: "m2",
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        code: "M02",
        title: "Redes de Computadores, Protocolos e Tráfego",
        description: "",
        practical_focus: "",
        sort_order: 2,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
    ],
    topics: [
      {
        id: "t1",
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        module_id: "m1",
        code: "1.1",
        slug: "1-1-arquitetura-so",
        title: "Arquitetura de SO, Processos, Memória e Permissões",
        description: "",
        objective: "",
        difficulty: "beginner",
        estimated_minutes: 90,
        require_theory: true,
        require_activity: false,
        require_assessment: false,
        sort_order: 1,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
      {
        id: "t2",
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        module_id: "m1",
        code: "1.2",
        slug: "1-2-linux-defesa",
        title: "Linux Essencial para Defesa",
        description: "",
        objective: "",
        difficulty: "beginner",
        estimated_minutes: 90,
        require_theory: true,
        require_activity: false,
        require_assessment: false,
        sort_order: 2,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
      {
        id: "t3",
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        module_id: "m2",
        code: "2.1",
        slug: "2-1-modelo-osi",
        title: "Modelo OSI, TCP/IP, Endereçamento IP e Sub-redes",
        description: "",
        objective: "",
        difficulty: "beginner",
        estimated_minutes: 90,
        require_theory: true,
        require_activity: false,
        require_assessment: false,
        sort_order: 1,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
    ],
    dependencies: [
      {
        id: "d1",
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        topic_id: "t2",
        prerequisite_topic_id: "t1",
        created_at: NOW,
      },
    ],
    progressRecords: [
      {
        id: "p1",
        user_id: USER_ID,
        topic_id: "t1",
        status: "completed",
        theory_completed: true,
        theory_completed_at: NOW,
        activity_completed: false,
        activity_completed_at: null,
        assessment_passed: false,
        assessment_passed_at: null,
        manual_unlock: false,
        manual_unlock_reason: null,
        manual_unlocked_by: null,
        manual_unlocked_at: null,
        manual_unlock_audit: [],
        started_at: NOW,
        completed_at: NOW,
        created_at: NOW,
        updated_at: NOW,
      },
    ],
  });
}

describe("DashboardContent (Referência visual oficial + integração real do Roadmap)", () => {
  it("renderiza todas as seções oficiais em estado vazio honesto quando não há roadmap", () => {
    render(<DashboardContent roadmap={null} />);

    expect(screen.getByRole("heading", { name: "SOC Academy" })).toBeInTheDocument();
    expect(screen.getByText("Estude. Pratique. Evolua.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver Meu Roadmap/i })).toHaveAttribute(
      "href",
      "/roadmap",
    );

    expect(screen.getAllByText("Ainda não há dados").length).toBe(4);
    expect(screen.queryByText("85%")).not.toBeInTheDocument();
    expect(screen.queryByText("72%")).not.toBeInTheDocument();
    expect(screen.queryByText("62h")).not.toBeInTheDocument();
    expect(screen.queryByText("Estudante Dedicado")).not.toBeInTheDocument();
    expect(screen.queryByText("Pentest Básico")).not.toBeInTheDocument();
  });

  it("exibe dados reais do Roadmap Principal preservando Cursos, Conquistas e Tempo de Estudo vazios", () => {
    const vm = createRoadmapFixture();
    render(<DashboardContent roadmap={vm} />);

    // Progresso real consistente (1/3 = 33%) no KPI e no Progresso Geral
    expect(screen.getAllByText("33%").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("1 de 3 tópicos")).toBeInTheDocument();
    expect(
      screen.getByText("1 de 3 tópicos concluídos em 2 módulos ativos."),
    ).toBeInTheDocument();

    // Cursos, Conquistas e Tempo de Estudo continuam honestamente vazios (3 cards)
    expect(screen.getAllByText("Ainda não há dados").length).toBe(3);

    // Módulos reais no Meu Roadmap
    expect(
      screen.getByText("Sistemas Operacionais e Ambiente Corporativo"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Redes de Computadores, Protocolos e Tráfego"),
    ).toBeInTheDocument();

    // Próximos passos recomendados reais apontando para /roadmap
    const nextLink = screen.getByRole("link", {
      name: /Estudar 1.2 — Linux Essencial para Defesa/i,
    });
    expect(nextLink).toHaveAttribute(
      "href",
      "/roadmap?slug=formacao-soc-n1-blue-team-junior&topic=1-2-linux-defesa",
    );
  });

  it("reflete contagem real de conteúdos publicados no KPI Cursos e direciona próximos passos para /estudos", () => {
    const vm = createRoadmapFixture();
    render(<DashboardContent roadmap={vm} publishedTopicIds={["t2"]} />);

    // Apenas Conquistas e Tempo de Estudo seguem sem dados (2 cards)
    expect(screen.getAllByText("Ainda não há dados").length).toBe(2);
    expect(screen.getByText("Disponíveis")).toBeInTheDocument();

    const studyLink = screen.getByRole("link", {
      name: /Estudar 1.2 — Linux Essencial para Defesa/i,
    });
    expect(studyLink).toHaveAttribute(
      "href",
      "/estudos/1-2-linux-defesa?roadmap=formacao-soc-n1-blue-team-junior",
    );
  });

  it("alterna dicas editoriais reais no componente Dicas do Dia", () => {
    render(<DashboardContent roadmap={null} />);
    expect(screen.getByText(/Triagem e Fontes:/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Ver próxima dica editorial/i }),
    );
    expect(screen.getByText(/Correlação de Logs:/i)).toBeInTheDocument();
  });

  it("renderiza estados estruturados do RoadmapPreviewCard", () => {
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
