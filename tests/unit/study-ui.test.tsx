// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildRoadmapViewModel } from "@/features/roadmaps/domain/progress";
import { computeTopicLessonProgress } from "@/features/study/domain/lessons";
import { extractTableOfContents } from "@/features/study/domain/markdown";
import type {
  LessonReaderViewModel,
  LibraryCatalogViewModel,
  TopicContentRecord,
  TopicLessonSummary,
  TopicStudyViewModel,
} from "@/features/study/domain/types";

const refreshMock = vi.fn();
const pushMock = vi.fn();
const toggleLessonMock = vi.fn<
  (...args: unknown[]) => Promise<{ ok: boolean; message: string }>
>(async () => ({
  ok: true,
  message: "Lição concluída (1 de 2 · 50%).",
}));
const startTopicMock = vi.fn<
  (...args: unknown[]) => Promise<{ ok: boolean; message: string }>
>(async () => ({
  ok: true,
  message: "Em andamento",
}));
const toggleTheoryMock = vi.fn<
  (
    ...args: unknown[]
  ) => Promise<{ ok: boolean; message: string; data: { status: "completed" } }>
>(async () => ({
  ok: true,
  message: "Teoria atualizada",
  data: { status: "completed" as const },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock, push: pushMock }),
}));

vi.mock("@/features/roadmaps/actions", () => ({
  startTopicAction: (...args: unknown[]) => startTopicMock(...args),
  toggleTheoryCompletionAction: (...args: unknown[]) => toggleTheoryMock(...args),
}));

vi.mock("@/features/study/actions", () => ({
  saveTopicContentAction: vi.fn(async () => ({ ok: true, message: "Salvo" })),
  archiveTopicContentAction: vi.fn(async () => ({ ok: true, message: "Arquivado" })),
  createResourceAction: vi.fn(async () => ({ ok: true, message: "Criado" })),
  archiveResourceAction: vi.fn(async () => ({ ok: true, message: "Arquivado" })),
  restoreResourceAction: vi.fn(async () => ({ ok: true, message: "Restaurado" })),
  linkTopicResourceAction: vi.fn(async () => ({ ok: true, message: "Vinculado" })),
  unlinkTopicResourceAction: vi.fn(async () => ({ ok: true, message: "Desvinculado" })),
  toggleLessonCompletionAction: (...args: unknown[]) => toggleLessonMock(...args),
}));

import { CoursesCatalogWorkspace } from "@/features/study/components/courses-catalog-workspace";
import { LessonReaderWorkspace } from "@/features/study/components/lesson-reader-workspace";
import { LibraryWorkspace } from "@/features/study/components/library-workspace";
import { TopicStudyWorkspace } from "@/features/study/components/topic-study-workspace";

afterEach(() => {
  cleanup();
  startTopicMock.mockClear();
  toggleTheoryMock.mockClear();
  toggleLessonMock.mockClear();
  pushMock.mockClear();
  refreshMock.mockClear();
});

const USER_ID = "00000000-0000-4000-8000-000000000001";
const ROADMAP_ID = "00000000-0000-4000-8000-000000000010";
const NOW = "2026-12-15T06:00:00.000Z";

function createStudyFixtures() {
  const roadmapVm = buildRoadmapViewModel({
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
    ],
    topics: [
      {
        id: "t1",
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        module_id: "m1",
        code: "1.1",
        slug: "m01-arquitetura-so-processos-memoria-permissoes",
        title: "Arquitetura de SO, Processos, Memória e Permissões",
        description: "User Mode vs Kernel Mode, processos, memória e permissões.",
        objective: "Interpretar processos, memória e privilégios em alertas SOC.",
        difficulty: "beginner",
        estimated_minutes: 60,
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
        slug: "m01-linux-essencial-para-defesa",
        title: "Linux Essencial para Defesa",
        description: "CLI e permissões POSIX.",
        objective: "Operar Linux defensivamente.",
        difficulty: "beginner",
        estimated_minutes: 90,
        require_theory: true,
        require_activity: true,
        require_assessment: true,
        sort_order: 2,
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
    progressRecords: [],
  });

  const markdown = [
    "## 1. User Mode vs. Kernel Mode",
    "",
    "Texto técnico aprofundado explicando anéis de execução e syscalls em endpoints corporativos.",
    "",
    "> [!IMPORTANT]",
    "> Sempre valide o caminho completo e o processo pai.",
    "",
    "[Link inseguro](javascript:alert(1)) e [Microsoft Learn](https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/user-mode-and-kernel-mode).",
    "",
    "## 2. Comandos Defensivos",
    "",
    "```bash",
    "# Comentario dentro do codigo",
    "ps -efH",
    "```",
  ].join("\n");

  const content: TopicContentRecord = {
    id: "content-1",
    user_id: USER_ID,
    topic_id: "t1",
    status: "published",
    version: 1,
    summary: "Base técnica de arquitetura de SO aplicada à triagem SOC N1.",
    body_markdown: markdown,
    learning_objectives: ["Diferenciar User Mode de Kernel Mode em investigações."],
    key_takeaways: ["Nunca valide um processo apenas pelo nome do executável."],
    estimated_read_minutes: 35,
    editorial_notes: "Tópico piloto validado.",
    published_at: NOW,
    archived_at: null,
    created_at: NOW,
    updated_at: NOW,
  };

  const publishedStudy: TopicStudyViewModel = {
    roadmapId: ROADMAP_ID,
    roadmapSlug: roadmapVm.roadmap.slug,
    roadmapTitle: roadmapVm.roadmap.title,
    topicVm: roadmapVm.topicsById["t1"]!,
    content,
    isPublished: true,
    toc: extractTableOfContents(markdown),
    lessons: [],
    lessonProgress: computeTopicLessonProgress([]),
    linkedResources: [
      {
        linkId: "link-1",
        relationRole: "primary_reference",
        sortOrder: 1,
        resource: {
          id: "res-1",
          user_id: USER_ID,
          title: "User Mode and Kernel Mode — Windows Drivers",
          description: "Documentação oficial da Microsoft sobre modos de execução.",
          url: "https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/user-mode-and-kernel-mode",
          institution: "Microsoft Learn",
          source_label: "Documentação Oficial",
          category: "official_docs",
          material_type: "documentation",
          level: "beginner",
          language: "en",
          is_official: true,
          archived_at: null,
          created_at: NOW,
          updated_at: NOW,
        },
      },
    ],
    previousTopic: null,
    nextTopic: {
      id: "t2",
      code: "1.2",
      slug: "m01-linux-essencial-para-defesa",
      title: "Linux Essencial para Defesa",
      moduleCode: "M01",
      status: "locked",
    },
    pilotTopicSlug: "m01-arquitetura-so-processos-memoria-permissoes",
    pilotTopicCode: "SO2.1",
  };

  const unpublishedStudy: TopicStudyViewModel = {
    ...publishedStudy,
    topicVm: roadmapVm.topicsById["t2"]!,
    content: null,
    isPublished: false,
    toc: [],
    linkedResources: [],
    previousTopic: {
      id: "t1",
      code: "1.1",
      slug: "m01-arquitetura-so-processos-memoria-permissoes",
      title: "Arquitetura de SO, Processos, Memória e Permissões",
      moduleCode: "M01",
      status: "available",
    },
    nextTopic: null,
  };

  return { roadmapVm, publishedStudy, unpublishedStudy };
}

describe("TopicStudyWorkspace (Experiência de Leitura, Segurança XSS e Progresso)", () => {
  it("renderiza tópico piloto publicado com TOC, callouts, referências oficiais e sem concluir automaticamente", () => {
    const { publishedStudy } = createStudyFixtures();
    render(<TopicStudyWorkspace study={publishedStudy} />);

    expect(
      screen.getByRole("heading", {
        name: "Arquitetura de SO, Processos, Memória e Permissões",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Objetivos de Aprendizagem")).toBeInTheDocument();
    expect(screen.getByText("Resumo dos Principais Conceitos")).toBeInTheDocument();
    expect(
      screen.getByText("User Mode and Kernel Mode — Windows Drivers"),
    ).toBeInTheDocument();

    // Link perigoso javascript: foi sanitizado e não possui href malicioso
    const badText = screen.getByText("Link inseguro");
    expect(badText.closest("a")).toBeNull();

    // Abrir a página NÃO marca automaticamente como concluído
    expect(toggleTheoryMock).not.toHaveBeenCalled();

    // Ação explícita chama o motor da Fase 5
    fireEvent.click(screen.getByRole("button", { name: /Concluir estudo teórico/i }));
    expect(toggleTheoryMock).toHaveBeenCalledWith({
      roadmapId: ROADMAP_ID,
      topicId: "t1",
      completed: true,
    });
  });

  it("exibe estado honesto de preparação para tópicos sem conteúdo publicado", () => {
    const { unpublishedStudy } = createStudyFixtures();
    render(<TopicStudyWorkspace study={unpublishedStudy} />);

    expect(screen.getByText("Conteúdo editorial em preparação")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Estudar tópico publicado \(SO2\.1\)/i }),
    ).toHaveAttribute(
      "href",
      "/estudos/m01-arquitetura-so-processos-memoria-permissoes",
    );
  });
});

describe("CoursesCatalogWorkspace (/cursos) e LibraryWorkspace (/biblioteca)", () => {
  it("filtra /cursos por estado real do estudante sem exibir tópicos bloqueados como disponíveis", () => {
    const { roadmapVm } = createStudyFixtures();
    render(
      <CoursesCatalogWorkspace
        roadmap={roadmapVm}
        contentByTopicId={{
          t1: {
            id: "content-1",
            topic_id: "t1",
            status: "published",
            version: 1,
            summary: "Resumo piloto.",
            estimated_read_minutes: 35,
            published_at: NOW,
            isPublished: true,
          },
          t2: {
            id: "content-2",
            topic_id: "t2",
            status: "published",
            version: 1,
            summary: "Conteúdo bloqueado.",
            estimated_read_minutes: 40,
            published_at: NOW,
            isPublished: true,
          },
        }}
      />,
    );

    expect(screen.getByText("2 de 2 publicados")).toBeInTheDocument();
    expect(screen.getByText("1 disponível(is) agora")).toBeInTheDocument();

    // Filtro Disponíveis exibe apenas t1 (available) e oculta t2 (locked)
    fireEvent.click(screen.getByRole("button", { name: /Disponíveis \(1\)/i }));
    expect(
      screen.getByText("Arquitetura de SO, Processos, Memória e Permissões"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Linux Essencial para Defesa")).not.toBeInTheDocument();

    // Filtro Indisponíveis / Bloqueados exibe apenas t2 (locked) com pré-requisito
    fireEvent.click(
      screen.getByRole("button", { name: /Indisponíveis \/ Bloqueados \(1\)/i }),
    );
    expect(screen.getByText("Linux Essencial para Defesa")).toBeInTheDocument();
    expect(screen.getByText(/Requer:\s*1\.1/i)).toBeInTheDocument();
  });

  it("exibe Visão Geral modular em /estudos/[slug] com Sumário de Lições e links reais de avaliação/laboratório", () => {
    const { publishedStudy } = createStudyFixtures();
    const lessons: TopicLessonSummary[] = [
      {
        id: "l1",
        topic_id: "t1",
        slug: "introducao-so",
        title: "Introdução ao Sistema Operacional",
        summary: "Conceitos iniciais.",
        objective: "Compreender o papel do SO.",
        estimated_minutes: 8,
        sort_order: 1,
        completed: true,
        completed_at: NOW,
      },
      {
        id: "l2",
        topic_id: "t1",
        slug: "user-vs-kernel",
        title: "User Mode vs. Kernel Mode",
        summary: "Fronteira de privilégios.",
        objective: "Diferenciar Ring 3 de Ring 0.",
        estimated_minutes: 10,
        sort_order: 2,
        completed: false,
        completed_at: null,
      },
    ];
    const modularStudy: TopicStudyViewModel = {
      ...publishedStudy,
      lessons,
      lessonProgress: computeTopicLessonProgress(lessons),
    };

    render(<TopicStudyWorkspace study={modularStudy} />);
    expect(screen.getByText("Sumário das Lições")).toBeInTheDocument();
    expect(screen.getByText("1 de 2 lições concluídas")).toBeInTheDocument();
    expect(screen.getByText("Em preparação editorial")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Continuar na lição 2/i })).toHaveAttribute(
      "href",
      "/estudos/m01-arquitetura-so-processos-memoria-permissoes/user-vs-kernel?roadmap=formacao-soc-n1-blue-team-junior",
    );

    cleanup();

    const withAssessments: TopicStudyViewModel = {
      ...modularStudy,
      practiceAndAssessments: {
        topicId: "t1",
        activities: [
          {
            id: "act-1",
            slug: "lab-so21-triagem",
            title: "Lab Prático: Triagem de Processos",
            difficulty: "intermediate",
            estimatedMinutes: 35,
            isMandatory: true,
            submissionsCount: 0,
            latestStatus: null,
            approved: false,
          },
        ],
        assessments: [
          {
            id: "asmt-1",
            slug: "prova-so21",
            title: "Avaliação Teórica: Arquitetura de SO",
            passingScorePercent: 70,
            estimatedMinutes: 20,
            isMandatory: true,
            questionsCount: 8,
            attemptsCount: 0,
            hasInProgressAttempt: false,
            bestScorePercent: null,
            latestScorePercent: null,
            passed: false,
          },
        ],
      },
    };

    render(<TopicStudyWorkspace study={withAssessments} />);
    expect(
      screen.getByRole("link", { name: /Lab Prático: Triagem de Processos/i }),
    ).toHaveAttribute(
      "href",
      "/avaliacoes/laboratorios/lab-so21-triagem?roadmap=formacao-soc-n1-blue-team-junior",
    );
    expect(
      screen.getByRole("link", { name: /Avaliação Teórica: Arquitetura de SO/i }),
    ).toHaveAttribute(
      "href",
      "/avaliacoes/provas/prova-so21?roadmap=formacao-soc-n1-blue-team-junior",
    );
  });

  it("renderiza LessonReaderWorkspace com figura segura, bloqueio XSS de imagem e conclusão explícita sem auto-concluir", () => {
    const { publishedStudy } = createStudyFixtures();
    const lessons: TopicLessonSummary[] = [
      {
        id: "l1",
        topic_id: "t1",
        slug: "introducao-so",
        title: "Introdução ao Sistema Operacional",
        summary: "Conceitos iniciais.",
        objective: "Compreender o papel do SO.",
        estimated_minutes: 8,
        sort_order: 1,
        completed: false,
        completed_at: null,
      },
      {
        id: "l2",
        topic_id: "t1",
        slug: "user-vs-kernel",
        title: "User Mode vs. Kernel Mode",
        summary: "Fronteira de privilégios.",
        objective: "Diferenciar Ring 3 de Ring 0.",
        estimated_minutes: 10,
        sort_order: 2,
        completed: false,
        completed_at: null,
      },
    ];
    const lessonMarkdown = [
      "## Arquitetura",
      "",
      '![Diagrama seguro](/images/diagrams/so21-user-kernel-processes.svg "Legenda oficial verificada")',
      "",
      "![Imagem bloqueada](javascript:alert(1))",
    ].join("\n");

    const reader: LessonReaderViewModel = {
      roadmapId: ROADMAP_ID,
      roadmapSlug: publishedStudy.roadmapSlug,
      roadmapTitle: publishedStudy.roadmapTitle,
      topicVm: publishedStudy.topicVm,
      lesson: {
        id: "l1",
        user_id: USER_ID,
        topic_id: "t1",
        slug: "introducao-so",
        title: "Introdução ao Sistema Operacional",
        summary: "Conceitos iniciais.",
        objective: "Compreender o papel do SO.",
        body_markdown: lessonMarkdown,
        key_takeaways: ["O SO media hardware e aplicativos."],
        estimated_minutes: 8,
        sort_order: 1,
        status: "published",
        published_at: NOW,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
      lessonCompleted: false,
      lessonCompletedAt: null,
      lessons,
      lessonProgress: computeTopicLessonProgress(lessons),
      previousLesson: null,
      nextLesson: lessons[1]!,
      toc: extractTableOfContents(lessonMarkdown),
      linkedResources: [],
    };

    render(<LessonReaderWorkspace reader={reader} />);

    expect(screen.getByText("Todas as lições")).toBeInTheDocument();
    expect(screen.getByText("Legenda oficial verificada")).toBeInTheDocument();
    const safeImg = screen.getByAltText("Diagrama seguro");
    expect(safeImg).toHaveAttribute(
      "src",
      "/images/diagrams/so21-user-kernel-processes.svg",
    );
    expect(screen.queryByAltText("Imagem bloqueada")).not.toBeInTheDocument();

    // Abrir lição NÃO dispara conclusão automática
    expect(toggleLessonMock).not.toHaveBeenCalled();

    // Clique explícito conclui a lição via Server Action
    fireEvent.click(
      screen.getByRole("button", { name: /Concluir lição e ir para a próxima/i }),
    );
    expect(toggleLessonMock).toHaveBeenCalledWith({
      roadmapId: ROADMAP_ID,
      topicId: "t1",
      lessonId: "l1",
      completed: true,
    });
  });

  it("filtra recursos da Biblioteca por categoria, busca e tópico relacionado", () => {
    const catalog: LibraryCatalogViewModel = {
      activeResources: [
        {
          resource: {
            id: "r1",
            user_id: USER_ID,
            title: "Microsoft Sysinternals — Sysmon",
            description: "Telemetria de processos, rede e acesso ao LSASS.",
            url: "https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon",
            institution: "Microsoft Sysinternals",
            source_label: "Ferramenta Oficial",
            category: "security_tools",
            material_type: "tool",
            level: "intermediate",
            language: "en",
            is_official: true,
            archived_at: null,
            created_at: NOW,
            updated_at: NOW,
          },
          linkedTopics: [
            {
              linkId: "lk1",
              topicId: "t44",
              code: "4.4",
              slug: "m04-telemetria-profunda-sysmon",
              title: "Telemetria Profunda com Sysmon",
              moduleCode: "M04",
              relationRole: "primary_reference",
            },
          ],
        },
        {
          resource: {
            id: "r2",
            user_id: USER_ID,
            title: "MITRE ATT&CK — T1055: Process Injection",
            description: "Técnicas de injeção de código em processos.",
            url: "https://attack.mitre.org/techniques/T1055/",
            institution: "MITRE ATT&CK",
            source_label: "Framework Oficial",
            category: "frameworks",
            material_type: "framework",
            level: "intermediate",
            language: "en",
            is_official: true,
            archived_at: null,
            created_at: NOW,
            updated_at: NOW,
          },
          linkedTopics: [
            {
              linkId: "lk2",
              topicId: "t11",
              code: "1.1",
              slug: "m01-arquitetura-so-processos-memoria-permissoes",
              title: "Arquitetura de SO",
              moduleCode: "M01",
              relationRole: "complementary",
            },
          ],
        },
      ],
      archivedResources: [],
      topics: [
        {
          id: "t11",
          code: "1.1",
          slug: "m01-arquitetura-so-processos-memoria-permissoes",
          title: "Arquitetura de SO",
          moduleCode: "M01",
          moduleTitle: "Sistemas Operacionais",
        },
        {
          id: "t44",
          code: "4.4",
          slug: "m04-telemetria-profunda-sysmon",
          title: "Telemetria Profunda com Sysmon",
          moduleCode: "M04",
          moduleTitle: "Telemetria",
        },
      ],
      countsByCategory: {
        official_docs: 0,
        security_tools: 1,
        technical_guides: 0,
        frameworks: 1,
        courses_platforms: 0,
        reference_articles: 0,
        labs_practice: 0,
      },
    };

    render(<LibraryWorkspace catalog={catalog} />);
    expect(screen.getByText("Microsoft Sysinternals — Sysmon")).toBeInTheDocument();
    expect(
      screen.getByText("MITRE ATT&CK — T1055: Process Injection"),
    ).toBeInTheDocument();

    // Filtra por categoria Frameworks
    fireEvent.click(screen.getByRole("button", { name: /Frameworks \(1\)/i }));
    expect(
      screen.queryByText("Microsoft Sysinternals — Sysmon"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("MITRE ATT&CK — T1055: Process Injection"),
    ).toBeInTheDocument();

    // Verifica link de tópico relacionado e proteção rel noopener noreferrer
    expect(screen.getByRole("link", { name: "1.1" })).toHaveAttribute(
      "href",
      "/estudos/m01-arquitetura-so-processos-memoria-permissoes",
    );
    expect(
      screen.getByRole("link", { name: /MITRE ATT&CK — T1055: Process Injection/i }),
    ).toHaveAttribute("rel", "noopener noreferrer");
  });
});
