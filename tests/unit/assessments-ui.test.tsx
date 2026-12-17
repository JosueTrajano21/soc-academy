// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildRoadmapViewModel } from "@/features/roadmaps/domain/progress";
import type {
  ActivityLabViewModel,
  AssessmentRunnerViewModel,
  AssessmentsHubViewModel,
} from "@/features/assessments/domain/types";

const refreshMock = vi.fn();
const startAttemptMock = vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => ({
  ok: true,
  message: "Tentativa iniciada",
  data: { attemptId: "att-1", resumed: false },
}));
const saveAnswerMock = vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => ({
  ok: true,
  message: "Salvo",
}));
const submitAttemptMock = vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => ({
  ok: true,
  message: "Aprovado com 100%",
  data: {
    scorePercent: 100,
    passed: true,
    earnedPoints: 2,
    maxPoints: 2,
    correctCount: 1,
    totalQuestions: 1,
    topicStatus: "completed",
    unlockedDependents: true,
  },
}));
const submitActivityMock = vi.fn<(...args: unknown[]) => Promise<unknown>>(
  async () => ({
    ok: true,
    message: "Entrega #1 registrada",
    data: { submissionId: "sub-1", submissionNumber: 1 },
  }),
);
const reviewActivityMock = vi.fn<(...args: unknown[]) => Promise<unknown>>(
  async () => ({
    ok: true,
    message: "Aprovada",
    data: {
      topicStatus: "awaiting_assessment",
      activityCompleted: true,
      unlockedDependents: false,
    },
  }),
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock, push: vi.fn() }),
}));

vi.mock("@/features/assessments/actions", () => ({
  startAssessmentAttemptAction: (...args: unknown[]) => startAttemptMock(...args),
  saveAttemptAnswerAction: (...args: unknown[]) => saveAnswerMock(...args),
  submitAssessmentAttemptAction: (...args: unknown[]) => submitAttemptMock(...args),
  submitActivityAction: (...args: unknown[]) => submitActivityMock(...args),
  reviewActivitySubmissionAction: (...args: unknown[]) => reviewActivityMock(...args),
}));

import { ActivityLabWorkspace } from "@/features/assessments/components/activity-lab-workspace";
import { AssessmentRunnerWorkspace } from "@/features/assessments/components/assessment-runner-workspace";
import { AssessmentsHubWorkspace } from "@/features/assessments/components/assessments-hub-workspace";

afterEach(() => {
  cleanup();
  startAttemptMock.mockClear();
  saveAnswerMock.mockClear();
  submitAttemptMock.mockClear();
  submitActivityMock.mockClear();
  reviewActivityMock.mockClear();
});

const USER_ID = "00000000-0000-4000-8000-000000000001";
const ROADMAP_ID = "00000000-0000-4000-8000-000000000010";
const NOW = "2026-12-17T04:40:00.000Z";

function createTopicVm() {
  const vm = buildRoadmapViewModel({
    roadmap: {
      id: ROADMAP_ID,
      user_id: USER_ID,
      slug: "formacao-soc-n1-blue-team-junior",
      title: "Formação SOC N1",
      description: "",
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
        code: "E01",
        title: "Fundamentos",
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
        code: "F1.1",
        slug: "e01-hardware",
        title: "Hardware e Inicialização",
        description: "",
        objective: "",
        difficulty: "beginner",
        estimated_minutes: 90,
        require_theory: true,
        require_activity: true,
        require_assessment: true,
        sort_order: 1,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
    ],
    dependencies: [],
    progressRecords: [],
  });
  return vm.topicsById["t1"]!;
}

describe("UI da Fase 7 (/avaliacoes, Executor de Provas e Laboratórios Práticos)", () => {
  it("renderiza central /avaliacoes com KPIs reais, filtros por tipo e estado vazio honesto de histórico", () => {
    const hub: AssessmentsHubViewModel = {
      roadmapId: ROADMAP_ID,
      roadmapSlug: "formacao-soc-n1-blue-team-junior",
      roadmapTitle: "Formação SOC N1",
      stages: [{ code: "E01", title: "Fundamentos" }],
      kpis: {
        publishedAssessments: 1,
        passedAssessments: 0,
        publishedActivities: 1,
        approvedActivities: 0,
        inProgressAttempts: 0,
        totalSubmittedAttempts: 0,
        passRatePercent: null,
        awaitingAssessmentTopics: 0,
      },
      assessments: [
        {
          assessment: {
            id: "asmt-1",
            user_id: USER_ID,
            topic_id: "t1",
            slug: "prova-f11",
            title: "Avaliação Oficial F1.1",
            description: "Verificação de hardware e UEFI.",
            instructions: "",
            passing_score_percent: 70,
            estimated_minutes: 20,
            is_mandatory: true,
            status: "published",
            published_at: NOW,
            archived_at: null,
            created_at: NOW,
            updated_at: NOW,
          },
          topicId: "t1",
          topicCode: "F1.1",
          topicSlug: "e01-hardware",
          topicTitle: "Hardware e Inicialização",
          moduleCode: "E01",
          moduleTitle: "Fundamentos",
          topicStatus: "available",
          pendingPrerequisiteCodes: [],
          questionsCount: 8,
          maxPoints: 10,
          attemptsCount: 0,
          inProgressAttemptId: null,
          inProgressAnsweredCount: 0,
          bestScorePercent: null,
          latestAttempt: null,
          passed: false,
        },
      ],
      activities: [
        {
          activity: {
            id: "act-1",
            user_id: USER_ID,
            topic_id: "t1",
            slug: "lab-f11",
            title: "Laboratório Prático F1.1",
            description: "Auditoria somente leitura.",
            learning_objectives: [],
            scenario: "",
            prerequisites_notes: [],
            tools_required: [],
            environment_notes: "",
            procedure_steps: ["Etapa 1"],
            challenge_prompt: "",
            evaluation_criteria: [],
            submission_instructions: "",
            required_evidences: [],
            estimated_minutes: 40,
            difficulty: "beginner",
            is_mandatory: true,
            allow_resubmission: true,
            sort_order: 1,
            status: "published",
            published_at: NOW,
            archived_at: null,
            created_at: NOW,
            updated_at: NOW,
          },
          topicId: "t1",
          topicCode: "F1.1",
          topicSlug: "e01-hardware",
          topicTitle: "Hardware e Inicialização",
          moduleCode: "E01",
          moduleTitle: "Fundamentos",
          topicStatus: "available",
          pendingPrerequisiteCodes: [],
          submissionsCount: 0,
          latestSubmission: null,
          approved: false,
        },
      ],
      recentHistory: [],
      topicProgressOverview: [],
    };

    render(<AssessmentsHubWorkspace hub={hub} />);
    expect(screen.getByText("Avaliação Oficial F1.1")).toBeInTheDocument();
    expect(screen.getByText("Laboratório Prático F1.1")).toBeInTheDocument();
    expect(screen.getByText("Nenhuma tentativa finalizada ainda")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Laboratórios \(1\)/i }));
    expect(screen.queryByText("Avaliação Oficial F1.1")).not.toBeInTheDocument();
    expect(screen.getByText("Laboratório Prático F1.1")).toBeInTheDocument();
  });

  it("executa tentativa ativa sem exibir gabarito ou explicação e exige confirmação antes do envio", () => {
    const runnerVm: AssessmentRunnerViewModel = {
      roadmapId: ROADMAP_ID,
      roadmapSlug: "formacao-soc-n1-blue-team-junior",
      roadmapTitle: "Formação SOC N1",
      topicVm: createTopicVm(),
      assessment: {
        id: "asmt-1",
        user_id: USER_ID,
        topic_id: "t1",
        slug: "prova-f11",
        title: "Avaliação Oficial F1.1",
        description: "Prova técnica.",
        instructions: "",
        passing_score_percent: 70,
        estimated_minutes: 20,
        is_mandatory: true,
        status: "published",
        published_at: NOW,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
      questionsCount: 1,
      maxPoints: 2,
      activeAttempt: {
        attempt: {
          id: "att-1",
          user_id: USER_ID,
          assessment_id: "asmt-1",
          topic_id: "t1",
          attempt_number: 1,
          status: "in_progress",
          passing_score_percent: 70,
          total_questions: 1,
          correct_count: 0,
          earned_points: 0,
          max_points: 2,
          score_percent: 0,
          passed: false,
          started_at: NOW,
          submitted_at: null,
          duration_seconds: null,
          feedback_summary: "",
          created_at: NOW,
          updated_at: NOW,
        },
        questions: [
          {
            id: "q1",
            question_type: "multiple_choice",
            prompt: "Qual é a característica da arquitetura Von Neumann?",
            difficulty: "beginner",
            points: 2,
            sort_order: 1,
            options: [
              {
                id: "o1",
                label: "A",
                option_text: "Memória compartilhada",
                sort_order: 1,
              },
              { id: "o2", label: "B", option_text: "Somente ROM", sort_order: 2 },
            ],
          },
        ],
        savedAnswers: {},
      },
      submittedReviews: [],
      bestScorePercent: null,
      hasPassed: false,
    };

    render(<AssessmentRunnerWorkspace vm={runnerVm} />);

    // Nunca exibe gabarito ou explicação durante tentativa ativa
    expect(screen.queryByText(/Gabarito/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Explicação técnica/i)).not.toBeInTheDocument();

    const finishBtn = screen.getByRole("button", { name: /Finalizar e corrigir/i });
    expect(finishBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("radio", { name: /Memória compartilhada/i }));
    expect(saveAnswerMock).toHaveBeenCalledWith({
      attemptId: "att-1",
      questionId: "q1",
      selectedOptionId: "o1",
    });
    expect(finishBtn).not.toBeDisabled();

    fireEvent.click(finishBtn);
    expect(screen.getByText(/Confirmar envio definitivo/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Confirmar envio/i }));
    expect(submitAttemptMock).toHaveBeenCalledWith({
      roadmapId: ROADMAP_ID,
      attemptId: "att-1",
      answers: [{ questionId: "q1", selectedOptionId: "o1" }],
    });
  });

  it("renderiza roteiro completo de laboratório prático, revisão de entrega e histórico", () => {
    const labVm: ActivityLabViewModel = {
      roadmapId: ROADMAP_ID,
      roadmapSlug: "formacao-soc-n1-blue-team-junior",
      roadmapTitle: "Formação SOC N1",
      topicVm: createTopicVm(),
      activity: {
        id: "act-1",
        user_id: USER_ID,
        topic_id: "t1",
        slug: "lab-f11",
        title: "Laboratório Prático F1.1",
        description: "Auditoria somente leitura.",
        learning_objectives: ["Coletar dados de CPU e UEFI."],
        scenario: "Inventário de 12 estações corporativas.",
        prerequisites_notes: ["Concluir F1.1"],
        tools_required: ["PowerShell ou Bash"],
        environment_notes: "Execução externa local sem VM dentro da plataforma.",
        procedure_steps: ["Etapa 1: executar lscpu"],
        challenge_prompt: "Refute a formatação rápida em SSD.",
        evaluation_criteria: ["Apresentou evidência sanitizada."],
        submission_instructions: "Envie seu relatório técnico.",
        required_evidences: ["Captura sanitizada (.png/.txt)"],
        estimated_minutes: 40,
        difficulty: "beginner",
        is_mandatory: true,
        allow_resubmission: true,
        sort_order: 1,
        status: "published",
        published_at: NOW,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
      submissions: [
        {
          id: "sub-1",
          user_id: USER_ID,
          activity_id: "act-1",
          topic_id: "t1",
          submission_number: 1,
          response_markdown:
            "Relatório completo de auditoria de hardware e NIST SP 800-88 Rev. 2.",
          evidence_files: [],
          checklist_confirmations: [],
          status: "submitted",
          evaluator_feedback: "",
          submitted_at: NOW,
          reviewed_at: null,
          created_at: NOW,
          updated_at: NOW,
        },
      ],
      hasApprovedSubmission: false,
      canSubmitNew: true,
    };

    render(<ActivityLabWorkspace vm={labVm} />);
    expect(screen.getByText("Laboratório Prático F1.1")).toBeInTheDocument();
    expect(
      screen.getByText(/Execução externa local sem VM dentro da plataforma/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Avaliação da Entrega #1")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Feedback técnico da avaliação/i), {
      target: { value: "Entrega completa atendendo todos os critérios." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Aprovar entrega prática/i }));
    expect(reviewActivityMock).toHaveBeenCalledWith({
      roadmapId: ROADMAP_ID,
      submissionId: "sub-1",
      decision: "approved",
      evaluatorFeedback: "Entrega completa atendendo todos os critérios.",
    });
  });
});
