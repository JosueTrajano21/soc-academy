import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePathMock = vi.fn();
const getUserMock = vi.fn();

const USER_ID = "00000000-0000-4000-8000-000000000001";
const OTHER_USER_ID = "00000000-0000-4000-8000-000000000099";
const ROADMAP_ID = "00000000-0000-4000-8000-000000000010";
const MODULE_ID = "00000000-0000-4000-8000-000000000020";
const TOPIC_F11_ID = "00000000-0000-4000-8000-000000000101";
const TOPIC_F12_ID = "00000000-0000-4000-8000-000000000102";
const ACTIVITY_ID = "00000000-0000-4000-8000-000000000301";
const ASSESSMENT_ID = "00000000-0000-4000-8000-000000000401";
const LOCKED_ASSESSMENT_ID = "00000000-0000-4000-8000-000000000402";
const Q1_ID = "00000000-0000-4000-8000-000000000501";
const Q2_ID = "00000000-0000-4000-8000-000000000502";
const Q1_WRONG_ID = "00000000-0000-4000-8000-000000000601";
const Q1_RIGHT_ID = "00000000-0000-4000-8000-000000000602";
const Q2_WRONG_ID = "00000000-0000-4000-8000-000000000603";
const Q2_RIGHT_ID = "00000000-0000-4000-8000-000000000604";
const NOW = "2026-12-17T04:30:00.000Z";

type Row = Record<string, unknown>;
type TableName =
  | "modules"
  | "topics"
  | "topic_dependencies"
  | "topic_progress"
  | "activities"
  | "activity_submissions"
  | "assessments"
  | "questions"
  | "question_options"
  | "assessment_attempts"
  | "attempt_answers";

let db: Record<TableName, Row[]>;

function resetDb() {
  db = {
    modules: [
      {
        id: MODULE_ID,
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        sort_order: 1,
        archived_at: null,
      },
    ],
    topics: [
      {
        id: TOPIC_F11_ID,
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        module_id: MODULE_ID,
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
      {
        id: TOPIC_F12_ID,
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        module_id: MODULE_ID,
        code: "F1.2",
        slug: "e01-binario",
        title: "Sistemas Numéricos",
        description: "",
        objective: "",
        difficulty: "beginner",
        estimated_minutes: 60,
        require_theory: true,
        require_activity: false,
        require_assessment: false,
        sort_order: 2,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
    ],
    topic_dependencies: [
      {
        id: "00000000-0000-4000-8000-000000000701",
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        topic_id: TOPIC_F12_ID,
        prerequisite_topic_id: TOPIC_F11_ID,
        created_at: NOW,
      },
    ],
    topic_progress: [
      {
        id: "00000000-0000-4000-8000-000000000801",
        user_id: USER_ID,
        topic_id: TOPIC_F11_ID,
        status: "in_progress",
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
        completed_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
      {
        id: "00000000-0000-4000-8000-000000000802",
        user_id: USER_ID,
        topic_id: TOPIC_F12_ID,
        status: "locked",
        theory_completed: false,
        theory_completed_at: null,
        activity_completed: false,
        activity_completed_at: null,
        assessment_passed: false,
        assessment_passed_at: null,
        manual_unlock: false,
        manual_unlock_reason: null,
        manual_unlocked_by: null,
        manual_unlocked_at: null,
        manual_unlock_audit: [],
        started_at: null,
        completed_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
    ],
    activities: [
      {
        id: ACTIVITY_ID,
        user_id: USER_ID,
        topic_id: TOPIC_F11_ID,
        slug: "lab-f11",
        title: "Lab F1.1",
        is_mandatory: true,
        allow_resubmission: true,
        status: "published",
        published_at: NOW,
        archived_at: null,
      },
    ],
    activity_submissions: [],
    assessments: [
      {
        id: ASSESSMENT_ID,
        user_id: USER_ID,
        topic_id: TOPIC_F11_ID,
        slug: "prova-f11",
        title: "Prova F1.1",
        passing_score_percent: 70,
        is_mandatory: true,
        status: "published",
        published_at: NOW,
        archived_at: null,
      },
      {
        id: LOCKED_ASSESSMENT_ID,
        user_id: USER_ID,
        topic_id: TOPIC_F12_ID,
        slug: "prova-f12",
        title: "Prova F1.2",
        passing_score_percent: 70,
        is_mandatory: true,
        status: "published",
        published_at: NOW,
        archived_at: null,
      },
    ],
    questions: [
      {
        id: Q1_ID,
        user_id: USER_ID,
        assessment_id: ASSESSMENT_ID,
        question_type: "multiple_choice",
        prompt: "Questão 1 de múltipla escolha sobre arquitetura.",
        explanation: "Explicação Q1.",
        difficulty: "beginner",
        points: 2,
        sort_order: 1,
        archived_at: null,
      },
      {
        id: Q2_ID,
        user_id: USER_ID,
        assessment_id: ASSESSMENT_ID,
        question_type: "true_false",
        prompt: "Questão 2 verdadeiro ou falso sobre NIST SP 800-88 Rev. 2.",
        explanation: "Explicação Q2.",
        difficulty: "intermediate",
        points: 1,
        sort_order: 2,
        archived_at: null,
      },
    ],
    question_options: [
      {
        id: Q1_WRONG_ID,
        user_id: USER_ID,
        question_id: Q1_ID,
        label: "A",
        option_text: "Errada",
        is_correct: false,
        sort_order: 1,
      },
      {
        id: Q1_RIGHT_ID,
        user_id: USER_ID,
        question_id: Q1_ID,
        label: "B",
        option_text: "Correta",
        is_correct: true,
        sort_order: 2,
      },
      {
        id: Q2_WRONG_ID,
        user_id: USER_ID,
        question_id: Q2_ID,
        label: "V",
        option_text: "Verdadeiro",
        is_correct: false,
        sort_order: 1,
      },
      {
        id: Q2_RIGHT_ID,
        user_id: USER_ID,
        question_id: Q2_ID,
        label: "F",
        option_text: "Falso",
        is_correct: true,
        sort_order: 2,
      },
    ],
    assessment_attempts: [],
    attempt_answers: [],
  };
}

function createQueryBuilder(table: string) {
  const tableKey = table as TableName;
  let op: "select" | "insert" | "upsert" | "update" = "select";
  let payload: Row | null = null;
  const filters: Array<(row: Row) => boolean> = [];
  let sortCol: string | null = null;
  let sortAsc = true;
  let limitCount: number | null = null;
  let expectSingle = false;

  const execute = () => {
    const rows = db[tableKey] ?? [];
    if (op === "insert" && payload) {
      const inserted: Row = {
        id: `00000000-0000-4000-8000-${String(rows.length + 900).padStart(12, "0")}`,
        started_at: NOW,
        ...payload,
      };
      rows.push(inserted);
      return { data: expectSingle ? inserted : [inserted], error: null };
    }

    if (op === "upsert" && payload) {
      const existing = rows.find(
        (r) =>
          r.attempt_id === payload!.attempt_id &&
          r.question_id === payload!.question_id,
      );
      if (existing) {
        Object.assign(existing, payload);
        return { data: expectSingle ? existing : [existing], error: null };
      }
      const inserted: Row = {
        id: `00000000-0000-4000-8000-${String(rows.length + 950).padStart(12, "0")}`,
        ...payload,
      };
      rows.push(inserted);
      return { data: expectSingle ? inserted : [inserted], error: null };
    }

    let matched = rows.filter((row) => filters.every((fn) => fn(row)));

    if (op === "update" && payload) {
      for (const row of matched) Object.assign(row, payload);
      return { data: expectSingle ? (matched[0] ?? null) : matched, error: null };
    }

    if (sortCol) {
      const col = sortCol;
      matched = [...matched].sort((a, b) => {
        const av = Number(a[col] ?? 0);
        const bv = Number(b[col] ?? 0);
        return sortAsc ? av - bv : bv - av;
      });
    }

    if (limitCount !== null) {
      matched = matched.slice(0, limitCount);
    }

    return {
      data: expectSingle ? (matched[0] ?? null) : [...matched],
      error: null,
    };
  };

  const builder = {
    select: () => builder,
    insert: (row: Row) => {
      op = "insert";
      payload = row;
      return builder;
    },
    upsert: (row: Row) => {
      op = "upsert";
      payload = row;
      return builder;
    },
    update: (patch: Row) => {
      op = "update";
      payload = patch;
      return builder;
    },
    eq: (col: string, val: unknown) => {
      filters.push((row) => row[col] === val);
      return builder;
    },
    in: (col: string, vals: unknown[]) => {
      filters.push((row) => vals.includes(row[col]));
      return builder;
    },
    is: (col: string, val: unknown) => {
      filters.push((row) => (row[col] ?? null) === val);
      return builder;
    },
    order: (col: string, opts?: { ascending?: boolean }) => {
      sortCol = col;
      sortAsc = opts?.ascending !== false;
      return builder;
    },
    limit: (n: number) => {
      limitCount = n;
      return builder;
    },
    single: () => {
      expectSingle = true;
      return Promise.resolve(execute());
    },
    maybeSingle: () => {
      expectSingle = true;
      return Promise.resolve(execute());
    },
    then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) =>
      Promise.resolve(execute()).then(resolve, reject),
  };

  return builder;
}

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: getUserMock },
    from: (table: string) => createQueryBuilder(table),
  })),
}));

import {
  reviewActivitySubmissionAction,
  saveAttemptAnswerAction,
  startAssessmentAttemptAction,
  submitActivityAction,
  submitAssessmentAttemptAction,
} from "@/features/assessments/actions";

beforeEach(() => {
  resetDb();
  revalidatePathMock.mockReset();
  getUserMock.mockReset();
  getUserMock.mockResolvedValue({ data: { user: { id: USER_ID } }, error: null });
});

describe("Server Actions da Fase 7 — Fluxo Completo Lab + Avaliação + Desbloqueio DAG", () => {
  it("bloqueia avaliação em tópico bloqueado e rejeita evidências de outro usuário", async () => {
    const lockedRes = await startAssessmentAttemptAction({
      roadmapId: ROADMAP_ID,
      assessmentId: LOCKED_ASSESSMENT_ID,
    });
    expect(lockedRes.ok).toBe(false);
    expect(lockedRes.message).toContain("bloqueado");

    const badEvidence = await submitActivityAction({
      roadmapId: ROADMAP_ID,
      activityId: ACTIVITY_ID,
      responseMarkdown:
        "Relatório técnico detalhado da execução do laboratório prático em ambiente isolado.",
      checklistConfirmations: ["Critério 1"],
      evidenceFiles: [
        {
          path: `${OTHER_USER_ID}/${ACTIVITY_ID}/stolen.png`,
          fileName: "stolen.png",
          mimeType: "image/png",
          sizeBytes: 1200,
          uploadedAt: NOW,
        },
      ],
    });
    expect(badEvidence.ok).toBe(false);
    expect(badEvidence.message).toContain("não autorizado");
  });

  it("executa ciclo pedagógico completo: lab -> revisão -> reenvio -> aprovação -> awaiting_assessment -> reprovação -> aprovação -> completed e desbloqueia F1.2", async () => {
    // 1. Submissão #1 do laboratório com evidência própria válida
    const sub1 = await submitActivityAction({
      roadmapId: ROADMAP_ID,
      activityId: ACTIVITY_ID,
      responseMarkdown:
        "Execução completa dos comandos somente leitura Get-CimInstance, Confirm-SecureBootUEFI e recomendação NIST SP 800-88 Rev. 2.",
      checklistConfirmations: ["Coleta de CPU/RAM"],
      evidenceFiles: [
        {
          path: `${USER_ID}/${ACTIVITY_ID}/ev-1.png`,
          fileName: "ev-1.png",
          mimeType: "image/png",
          sizeBytes: 2400,
          uploadedAt: NOW,
        },
      ],
    });
    expect(sub1.ok).toBe(true);
    expect(sub1.data?.submissionNumber).toBe(1);

    // 2. Solicitar revisão mantém activity_completed = false e permite reenvio
    const rev1 = await reviewActivitySubmissionAction({
      roadmapId: ROADMAP_ID,
      submissionId: sub1.data!.submissionId,
      decision: "revision_requested",
      evaluatorFeedback: "Faltou detalhar a distinção entre Verification e Validation.",
    });
    expect(rev1.ok).toBe(true);
    expect(rev1.data?.activityCompleted).toBe(false);

    // 3. Reenvio #2 preservando entrega #1 no histórico e aprovação da entrega #2
    const sub2 = await submitActivityAction({
      roadmapId: ROADMAP_ID,
      activityId: ACTIVITY_ID,
      responseMarkdown:
        "Relatório revisado incluindo Verification vs. Validation segundo a NIST SP 800-88 Rev. 2 (2025) e análise de Secure Boot/TPM.",
      checklistConfirmations: ["Coleta de CPU/RAM", "NIST SP 800-88 Rev. 2"],
      evidenceFiles: [],
    });
    expect(sub2.ok).toBe(true);
    expect(sub2.data?.submissionNumber).toBe(2);
    expect(db.activity_submissions).toHaveLength(2);

    const rev2 = await reviewActivitySubmissionAction({
      roadmapId: ROADMAP_ID,
      submissionId: sub2.data!.submissionId,
      decision: "approved",
      evaluatorFeedback: "Todos os critérios atendidos com rigor técnico.",
    });
    expect(rev2.ok).toBe(true);
    expect(rev2.data?.activityCompleted).toBe(true);
    // Com teoria=true, lab=true e prova=false -> transita exatamente para awaiting_assessment!
    expect(rev2.data?.topicStatus).toBe("awaiting_assessment");
    expect(db.topic_progress.find((r) => r.topic_id === TOPIC_F12_ID)?.status).toBe(
      "locked",
    );

    // 4. Inicia Tentativa #1 (retomada idempotente impede duplicata)
    const start1 = await startAssessmentAttemptAction({
      roadmapId: ROADMAP_ID,
      assessmentId: ASSESSMENT_ID,
    });
    expect(start1.ok).toBe(true);
    const resume1 = await startAssessmentAttemptAction({
      roadmapId: ROADMAP_ID,
      assessmentId: ASSESSMENT_ID,
    });
    expect(resume1.ok).toBe(true);
    expect(resume1.data?.attemptId).toBe(start1.data?.attemptId);
    expect(resume1.data?.resumed).toBe(true);

    // 5. Reprovação na Tentativa #1 (1/3 pts = 33%) NÃO conclui tópico nem desbloqueia F1.2
    const failSubmit = await submitAssessmentAttemptAction({
      roadmapId: ROADMAP_ID,
      attemptId: start1.data!.attemptId,
      answers: [
        { questionId: Q1_ID, selectedOptionId: Q1_WRONG_ID },
        { questionId: Q2_ID, selectedOptionId: Q2_RIGHT_ID },
      ],
    });
    expect(failSubmit.ok).toBe(true);
    expect(failSubmit.data?.passed).toBe(false);
    expect(failSubmit.data?.scorePercent).toBe(33);
    expect(failSubmit.data?.topicStatus).toBe("awaiting_assessment");
    expect(failSubmit.data?.unlockedDependents).toBe(false);

    // 6. Tentativa finalizada é imutável: bloqueia envio duplicado e bloqueia edição de resposta
    const dupSubmit = await submitAssessmentAttemptAction({
      roadmapId: ROADMAP_ID,
      attemptId: start1.data!.attemptId,
      answers: [
        { questionId: Q1_ID, selectedOptionId: Q1_RIGHT_ID },
        { questionId: Q2_ID, selectedOptionId: Q2_RIGHT_ID },
      ],
    });
    expect(dupSubmit.ok).toBe(false);
    expect(dupSubmit.message).toContain("imutável");

    const tamperAnswer = await saveAttemptAnswerAction({
      attemptId: start1.data!.attemptId,
      questionId: Q1_ID,
      selectedOptionId: Q1_RIGHT_ID,
    });
    expect(tamperAnswer.ok).toBe(false);

    // 7. Nova Tentativa #2 com aprovação (100%) conclui F1.1 e desbloqueia F1.2 automaticamente!
    const start2 = await startAssessmentAttemptAction({
      roadmapId: ROADMAP_ID,
      assessmentId: ASSESSMENT_ID,
    });
    expect(start2.ok).toBe(true);
    expect(start2.data?.resumed).toBe(false);

    const passSubmit = await submitAssessmentAttemptAction({
      roadmapId: ROADMAP_ID,
      attemptId: start2.data!.attemptId,
      answers: [
        { questionId: Q1_ID, selectedOptionId: Q1_RIGHT_ID },
        { questionId: Q2_ID, selectedOptionId: Q2_RIGHT_ID },
      ],
    });
    expect(passSubmit.ok).toBe(true);
    expect(passSubmit.data?.passed).toBe(true);
    expect(passSubmit.data?.scorePercent).toBe(100);
    expect(passSubmit.data?.topicStatus).toBe("completed");
    expect(passSubmit.data?.unlockedDependents).toBe(true);
    expect(db.topic_progress.find((r) => r.topic_id === TOPIC_F12_ID)?.status).toBe(
      "available",
    );
    // Ambas as tentativas (#1 reprovada e #2 aprovada) preservadas no histórico
    expect(db.assessment_attempts).toHaveLength(2);
  });
});
