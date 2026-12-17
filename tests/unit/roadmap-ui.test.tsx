// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildRoadmapViewModel } from "@/features/roadmaps/domain/progress";
import type {
  ModuleRecord,
  RoadmapListItem,
  RoadmapRecord,
  TopicDependencyRecord,
  TopicProgressRecord,
  TopicRecord,
} from "@/features/roadmaps/domain/types";

const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock, push: vi.fn() }),
}));

vi.mock("@/features/roadmaps/actions", () => ({
  startTopicAction: vi.fn(async () => ({ ok: true, message: "Iniciado" })),
  toggleTheoryCompletionAction: vi.fn(async () => ({
    ok: true,
    message: "Atualizado",
  })),
  manualUnlockTopicAction: vi.fn(async () => ({ ok: true, message: "Liberado" })),
  addTopicDependencyAction: vi.fn(async () => ({ ok: true, message: "Vinculado" })),
  removeTopicDependencyAction: vi.fn(async () => ({ ok: true, message: "Removido" })),
  createRoadmapAction: vi.fn(async () => ({ ok: true, message: "Criado" })),
  updateRoadmapAction: vi.fn(async () => ({ ok: true, message: "Atualizado" })),
  setPrimaryRoadmapAction: vi.fn(async () => ({ ok: true, message: "Principal" })),
  archiveRoadmapAction: vi.fn(async () => ({ ok: true, message: "Arquivado" })),
  restoreRoadmapAction: vi.fn(async () => ({ ok: true, message: "Restaurado" })),
  createModuleAction: vi.fn(async () => ({ ok: true, message: "Criado" })),
  updateModuleAction: vi.fn(async () => ({ ok: true, message: "Atualizado" })),
  reorderModuleAction: vi.fn(async () => ({ ok: true, message: "Reordenado" })),
  archiveModuleAction: vi.fn(async () => ({ ok: true, message: "Arquivado" })),
  restoreModuleAction: vi.fn(async () => ({ ok: true, message: "Restaurado" })),
  createTopicAction: vi.fn(async () => ({ ok: true, message: "Criado" })),
  updateTopicAction: vi.fn(async () => ({ ok: true, message: "Atualizado" })),
  reorderTopicAction: vi.fn(async () => ({ ok: true, message: "Reordenado" })),
  archiveTopicAction: vi.fn(async () => ({ ok: true, message: "Arquivado" })),
  restoreTopicAction: vi.fn(async () => ({ ok: true, message: "Restaurado" })),
}));

import { buildFocusedStageGraphElements } from "@/features/roadmaps/components/graph-roadmap-view";
import { RoadmapWorkspace } from "@/features/roadmaps/components/roadmap-workspace";
import { TracksWorkspace } from "@/features/roadmaps/components/tracks-workspace";

beforeAll(() => {
  // React Flow requer ResizeObserver e DOMMatrixReadOnly em jsdom
  class MockResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
  if (typeof globalThis.DOMMatrixReadOnly === "undefined") {
    globalThis.DOMMatrixReadOnly = class {
      m22 = 1;
      m11 = 1;
    } as unknown as typeof DOMMatrixReadOnly;
  }
});

afterEach(() => {
  cleanup();
});

const USER_ID = "00000000-0000-4000-8000-000000000001";
const ROADMAP_ID = "00000000-0000-4000-8000-000000000010";
const NOW = "2026-12-15T05:00:00.000Z";

function createSampleViewModel() {
  const roadmap: RoadmapRecord = {
    id: ROADMAP_ID,
    user_id: USER_ID,
    slug: "formacao-soc-n1-blue-team-junior",
    title: "Formação Analista de SOC N1 e Blue Team Júnior",
    description: "Trilha principal aprovada de formação SOC N1.",
    status: "active",
    is_primary: true,
    sort_order: 1,
    archived_at: null,
    created_at: NOW,
    updated_at: NOW,
  };

  const modules: ModuleRecord[] = [
    {
      id: "m1",
      user_id: USER_ID,
      roadmap_id: ROADMAP_ID,
      code: "M01",
      title: "Sistemas Operacionais e Ambiente Corporativo",
      description: "Fundamentos de SO e Active Directory.",
      practical_focus: "Enumeração de processos e serviços.",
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
      description: "Análise de pacotes e TCP/IP.",
      practical_focus: "Wireshark e PCAP.",
      sort_order: 2,
      archived_at: null,
      created_at: NOW,
      updated_at: NOW,
    },
  ];

  const topics: TopicRecord[] = [
    {
      id: "t1",
      user_id: USER_ID,
      roadmap_id: ROADMAP_ID,
      module_id: "m1",
      code: "1.1",
      slug: "1-1-arquitetura-so",
      title: "Arquitetura de SO, Processos, Memória e Permissões",
      description: "Kernel, user-mode e escalonamento.",
      objective: "Compreender anatomia de processos.",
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
      description: "CLI, systemd e permissões Linux.",
      objective: "Operar terminal Linux para triagem.",
      difficulty: "beginner",
      estimated_minutes: 120,
      require_theory: true,
      require_activity: false,
      require_assessment: false,
      sort_order: 2,
      archived_at: null,
      created_at: NOW,
      updated_at: NOW,
    },
  ];

  const dependencies: TopicDependencyRecord[] = [
    {
      id: "dep-1",
      user_id: USER_ID,
      roadmap_id: ROADMAP_ID,
      topic_id: "t2",
      prerequisite_topic_id: "t1",
      created_at: NOW,
    },
  ];

  const progressRecords: TopicProgressRecord[] = [];

  return buildRoadmapViewModel({
    roadmap,
    modules,
    topics,
    dependencies,
    progressRecords,
  });
}

describe("RoadmapWorkspace (Guiada, Gráfica e Sincronização)", () => {
  it("renderiza Visualização Guiada, filtros por estado e detalhes do tópico selecionado", () => {
    const vm = createSampleViewModel();
    render(<RoadmapWorkspace viewModel={vm} />);

    expect(
      screen.getByRole("heading", {
        name: "Formação Analista de SOC N1 e Blue Team Júnior",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/2 etapas · 2 tópicos ativos/i)).toBeInTheDocument();
    expect(screen.getByText(/Requer: 1.1/i)).toBeInTheDocument();

    // Revelação progressiva: etapa 1 (foco atual) expandida em lista vertical ordenada (<ol>)
    expect(screen.getByRole("button", { name: /Expandir todas/i })).toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: /Sequência ordenada de tópicos da etapa M01/i }),
    ).toBeInTheDocument();

    // Filtra apenas tópicos bloqueados
    fireEvent.click(screen.getByRole("button", { name: "Bloqueados" }));
    const blockedTopicItems = screen.getAllByText("Linux Essencial para Defesa");
    expect(blockedTopicItems.length).toBeGreaterThanOrEqual(1);

    // Seleciona tópico bloqueado e verifica painel de detalhes com ação de liberação manual
    fireEvent.click(blockedTopicItems[0]!);
    expect(
      screen.getByText(/Tópico bloqueado por pré-requisitos/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Solicitar liberação manual justificada/i }),
    ).toBeInTheDocument();
  });

  it("sincroniza a seleção entre Visualização Guiada e Mapa e Dependências (Macro + Foco)", () => {
    const vm = createSampleViewModel();
    render(<RoadmapWorkspace viewModel={vm} />);

    // Seleciona 1.2 na guiada
    fireEvent.click(screen.getAllByText("Linux Essencial para Defesa")[0]!);

    // Alterna para Mapa e Dependências
    fireEvent.click(screen.getByRole("tab", { name: /Mapa e Dependências/i }));

    // Nível 1 (Mapa Macro) + Nível 2 (Foco na Etapa) + legenda acessível dos 5 estados
    expect(
      screen.getByRole("img", {
        name: "Mapa macro de dependências entre etapas do roadmap",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Legenda dos estados dos tópicos"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Visualização gráfica do roadmap"),
    ).toBeInTheDocument();
    expect(screen.getByText(/1 pré-requisito\(s\) na cadeia/i)).toBeInTheDocument();

    // Alterna para grafo completo e volta ao foco na etapa
    fireEvent.click(screen.getByRole("button", { name: /Grafo completo/i }));
    expect(screen.getByText(/Visão Completa do Grafo/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Foco na etapa/i }));
    expect(screen.getByText(/Nível 2 · Foco em M01/i)).toBeInTheDocument();

    // Painel lateral mantém exatamente o mesmo tópico 1.2 selecionado
    expect(screen.getByLabelText("Detalhes do tópico 1.2")).toBeInTheDocument();

    // Alterna para a aba administrativa Gerenciar Estrutura
    fireEvent.click(screen.getByRole("tab", { name: /Gerenciar Estrutura/i }));
    expect(
      screen.getByText(/Dependências entre tópicos \(DAG anti-ciclo\)/i),
    ).toBeInTheDocument();
  });

  it("constrói grafo focado apenas com nós e arestas internas da etapa selecionada", () => {
    const vm = createSampleViewModel();
    const focused = buildFocusedStageGraphElements(vm, vm.modules[0]!, "t2", ["t1"]);

    expect(focused.nodes.length).toBe(2);
    expect(focused.edges.length).toBe(1);
    expect(focused.nodes[0]?.data.hasPublishedContent).toBe(true);
    expect(focused.upstreamCount).toBe(1);
    expect(focused.downstreamCount).toBe(0);
  });

  it("exibe estado vazio honesto quando roadmap planejado ainda não tem módulos", () => {
    const emptyVm = buildRoadmapViewModel({
      roadmap: {
        id: "rm-planned",
        user_id: USER_ID,
        slug: "transicao-soc-n2",
        title: "Transição para SOC N2",
        description: "Trilha planejada.",
        status: "planned",
        is_primary: false,
        sort_order: 2,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
      modules: [],
      topics: [],
      dependencies: [],
      progressRecords: [],
    });

    render(<RoadmapWorkspace viewModel={emptyVm} />);
    expect(screen.getByText("Nenhum módulo ativo neste roadmap")).toBeInTheDocument();
  });
});

describe("TracksWorkspace (/trilhas)", () => {
  it("lista trilha principal ativa e trilhas futuras planejadas", () => {
    const items: RoadmapListItem[] = [
      {
        roadmap: {
          id: ROADMAP_ID,
          user_id: USER_ID,
          slug: "formacao-soc-n1-blue-team-junior",
          title: "Formação Analista de SOC N1 e Blue Team Júnior",
          description: "Trilha principal.",
          status: "active",
          is_primary: true,
          sort_order: 1,
          archived_at: null,
          created_at: NOW,
          updated_at: NOW,
        },
        activeModulesCount: 9,
        activeTopicsCount: 39,
        completedTopicsCount: 0,
        progressPercent: 0,
      },
      {
        roadmap: {
          id: "rm-2",
          user_id: USER_ID,
          slug: "transicao-soc-n2-blue-team-intermediario",
          title: "Transição para SOC N2 e Blue Team Intermediário",
          description: "Trilha planejada N2.",
          status: "planned",
          is_primary: false,
          sort_order: 2,
          archived_at: null,
          created_at: NOW,
          updated_at: NOW,
        },
        activeModulesCount: 0,
        activeTopicsCount: 0,
        completedTopicsCount: 0,
        progressPercent: 0,
      },
    ];

    render(<TracksWorkspace roadmaps={items} />);
    expect(
      screen.getByText("Formação Analista de SOC N1 e Blue Team Júnior"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Transição para SOC N2 e Blue Team Intermediário"),
    ).toBeInTheDocument();
    expect(screen.getByText("Principal")).toBeInTheDocument();
    expect(screen.getByText("Planejado")).toBeInTheDocument();
  });
});
