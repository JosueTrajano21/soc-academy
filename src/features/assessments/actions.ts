"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database.types";
import type { TopicStatus } from "@/features/roadmaps/domain/types";
import { syncRoadmapProgressStatuses } from "@/features/roadmaps/repositories/progress-sync";
import { isOwnedEvidencePath } from "@/features/assessments/domain/evidence";
import {
  areMandatoryActivitiesApproved,
  areMandatoryAssessmentsPassed,
  gradeAssessmentSubmission,
} from "@/features/assessments/domain/grading";
import type {
  ActivityEvidenceFile,
  QuestionType,
  ServerQuestionOptionRecord,
  ServerQuestionRecord,
} from "@/features/assessments/domain/types";
import {
  reviewActivitySubmissionSchema,
  saveAttemptAnswerSchema,
  startAssessmentAttemptSchema,
  submitActivitySchema,
  submitAssessmentAttemptSchema,
} from "@/features/assessments/schemas";
import type { TopicDifficulty } from "@/features/roadmaps/domain/types";

export interface AssessmentActionResult<T = undefined> {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
  data?: T;
}

function mapZodErrors(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

function revalidateAssessmentRoutes() {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/roadmap");
  revalidatePath("/cursos");
  revalidatePath("/estudos", "layout");
  revalidatePath("/avaliacoes", "layout");
  revalidatePath("/avaliacoes");
}

async function getAuthClient() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false as const,
      result: {
        ok: false,
        message: "Sessão expirada. Faça login novamente para continuar.",
      },
    };
  }

  return { ok: true as const, supabase, userId: user.id };
}

// ---------------------------------------------------------------------------
// 1. Assessment Attempt Lifecycle (strictly server-graded & immutable)
// ---------------------------------------------------------------------------

export async function startAssessmentAttemptAction(input: {
  roadmapId: string;
  assessmentId: string;
}): Promise<AssessmentActionResult<{ attemptId: string; resumed: boolean }>> {
  const parsed = startAssessmentAttemptSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dados inválidos para iniciar a avaliação.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;
  const { supabase, userId } = auth;
  const { roadmapId, assessmentId } = parsed.data;

  const { data: assessment } = await supabase
    .from("assessments")
    .select("id, topic_id, passing_score_percent, status, archived_at")
    .eq("id", assessmentId)
    .eq("user_id", userId)
    .eq("status", "published")
    .is("archived_at", null)
    .maybeSingle();

  if (!assessment) {
    return { ok: false, message: "Avaliação publicada não encontrada." };
  }

  const statuses = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const topicStatus = statuses.get(assessment.topic_id);

  if (!topicStatus) {
    return { ok: false, message: "Tópico associado não encontrado neste roadmap." };
  }

  if (topicStatus === "locked") {
    return {
      ok: false,
      message:
        "Este tópico está bloqueado por pré-requisitos pendentes. Conclua os pré-requisitos antes de iniciar a avaliação.",
    };
  }

  // Resume existing in-progress attempt idempotently (prevents concurrent duplicates)
  const { data: existingInProgress } = await supabase
    .from("assessment_attempts")
    .select("id")
    .eq("user_id", userId)
    .eq("assessment_id", assessment.id)
    .eq("status", "in_progress")
    .maybeSingle();

  if (existingInProgress) {
    return {
      ok: true,
      message: "Tentativa em andamento retomada.",
      data: { attemptId: existingInProgress.id, resumed: true },
    };
  }

  const [questionsRes, latestAttemptRes] = await Promise.all([
    supabase
      .from("questions")
      .select("id, points")
      .eq("user_id", userId)
      .eq("assessment_id", assessment.id)
      .is("archived_at", null),
    supabase
      .from("assessment_attempts")
      .select("attempt_number")
      .eq("user_id", userId)
      .eq("assessment_id", assessment.id)
      .order("attempt_number", { ascending: false })
      .limit(1),
  ]);

  const activeQuestions = questionsRes.data ?? [];
  if (activeQuestions.length === 0) {
    return {
      ok: false,
      message: "Esta avaliação ainda não possui questões cadastradas.",
    };
  }

  const maxPoints = activeQuestions.reduce((acc, q) => acc + q.points, 0);
  const nextNumber = (latestAttemptRes.data?.[0]?.attempt_number ?? 0) + 1;

  const { data: inserted, error: insertErr } = await supabase
    .from("assessment_attempts")
    .insert({
      user_id: userId,
      assessment_id: assessment.id,
      topic_id: assessment.topic_id,
      attempt_number: nextNumber,
      status: "in_progress",
      passing_score_percent: assessment.passing_score_percent,
      total_questions: activeQuestions.length,
      max_points: maxPoints,
    })
    .select("id")
    .single();

  if (insertErr || !inserted) {
    // Handle concurrent unique-index race gracefully by fetching the winning in_progress row
    if (insertErr?.code === "23505") {
      const { data: raced } = await supabase
        .from("assessment_attempts")
        .select("id")
        .eq("user_id", userId)
        .eq("assessment_id", assessment.id)
        .eq("status", "in_progress")
        .maybeSingle();
      if (raced) {
        return {
          ok: true,
          message: "Tentativa em andamento retomada.",
          data: { attemptId: raced.id, resumed: true },
        };
      }
    }
    return { ok: false, message: "Não foi possível iniciar uma nova tentativa." };
  }

  // Mark topic started if not yet started
  await supabase
    .from("topic_progress")
    .update({ started_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("topic_id", assessment.topic_id)
    .is("started_at", null);

  await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  revalidateAssessmentRoutes();

  return {
    ok: true,
    message: `Tentativa #${nextNumber} iniciada. Boa prova!`,
    data: { attemptId: inserted.id, resumed: false },
  };
}

export async function saveAttemptAnswerAction(input: {
  attemptId: string;
  questionId: string;
  selectedOptionId: string;
}): Promise<AssessmentActionResult> {
  const parsed = saveAttemptAnswerSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Resposta inválida." };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;
  const { supabase, userId } = auth;
  const { attemptId, questionId, selectedOptionId } = parsed.data;

  const { data: attempt } = await supabase
    .from("assessment_attempts")
    .select("id, status")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!attempt) {
    return { ok: false, message: "Tentativa não encontrada." };
  }

  if (attempt.status !== "in_progress") {
    return {
      ok: false,
      message: "Esta tentativa já foi finalizada e não pode ser alterada.",
    };
  }

  // Always persist neutral grading flags (is_correct=false, points_awarded=0) until server submission
  const { error } = await supabase.from("attempt_answers").upsert(
    {
      user_id: userId,
      attempt_id: attemptId,
      question_id: questionId,
      selected_option_id: selectedOptionId,
      is_correct: false,
      points_awarded: 0,
    },
    { onConflict: "attempt_id,question_id" },
  );

  if (error) {
    return {
      ok: false,
      message: "Não foi possível registrar a alternativa selecionada.",
    };
  }

  return { ok: true, message: "Resposta salva." };
}

export async function submitAssessmentAttemptAction(input: {
  roadmapId: string;
  attemptId: string;
  answers: Array<{ questionId: string; selectedOptionId: string }>;
}): Promise<
  AssessmentActionResult<{
    scorePercent: number;
    passed: boolean;
    earnedPoints: number;
    maxPoints: number;
    correctCount: number;
    totalQuestions: number;
    topicStatus: TopicStatus;
    unlockedDependents: boolean;
  }>
> {
  const parsed = submitAssessmentAttemptSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ??
        "Dados inválidos para finalizar a avaliação.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;
  const { supabase, userId } = auth;
  const { roadmapId, attemptId, answers } = parsed.data;

  // 1. Load attempt and guard against duplicate or tampered submissions
  const { data: attempt } = await supabase
    .from("assessment_attempts")
    .select("*")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!attempt) {
    return { ok: false, message: "Tentativa de avaliação não encontrada." };
  }

  if (attempt.status === "submitted") {
    return {
      ok: false,
      message:
        "Esta tentativa já foi finalizada anteriormente e é imutável. Inicie uma nova tentativa caso deseje refazer a avaliação.",
    };
  }

  // 2. Enforce Roadmap prerequisite lock on server
  const statusesBefore = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const currentTopicStatus = statusesBefore.get(attempt.topic_id);

  if (!currentTopicStatus || currentTopicStatus === "locked") {
    return {
      ok: false,
      message:
        "Este tópico está bloqueado por pré-requisitos. Não é possível submeter a avaliação.",
    };
  }

  // 3. Load authoritative questions & answer key strictly on the server
  const { data: rawQuestions } = await supabase
    .from("questions")
    .select("*")
    .eq("user_id", userId)
    .eq("assessment_id", attempt.assessment_id)
    .is("archived_at", null)
    .order("sort_order", { ascending: true });

  const serverQuestions: ServerQuestionRecord[] = (rawQuestions ?? []).map((q) => ({
    id: q.id,
    user_id: q.user_id,
    assessment_id: q.assessment_id,
    question_type: q.question_type as QuestionType,
    prompt: q.prompt,
    explanation: q.explanation,
    difficulty: q.difficulty as TopicDifficulty,
    points: q.points,
    sort_order: q.sort_order,
    archived_at: q.archived_at,
  }));

  const questionIds = serverQuestions.map((q) => q.id);
  const { data: rawOptions } =
    questionIds.length > 0
      ? await supabase
          .from("question_options")
          .select("*")
          .eq("user_id", userId)
          .in("question_id", questionIds)
          .order("sort_order", { ascending: true })
      : { data: [] };

  const optionsByQuestionId = new Map<string, ServerQuestionOptionRecord[]>();
  for (const opt of rawOptions ?? []) {
    const list = optionsByQuestionId.get(opt.question_id) ?? [];
    list.push({
      id: opt.id,
      user_id: opt.user_id,
      question_id: opt.question_id,
      label: opt.label,
      option_text: opt.option_text,
      is_correct: opt.is_correct,
      sort_order: opt.sort_order,
    });
    optionsByQuestionId.set(opt.question_id, list);
  }

  // 4. Authoritative server-side grading
  const graded = gradeAssessmentSubmission({
    questions: serverQuestions,
    optionsByQuestionId,
    submittedAnswers: answers,
    passingScorePercent: attempt.passing_score_percent,
  });

  if (!graded.ok) {
    return { ok: false, message: graded.message };
  }

  // 5. Persist graded answers while attempt is still `in_progress`
  for (const row of graded.gradedAnswers) {
    const { error: ansErr } = await supabase.from("attempt_answers").upsert(
      {
        user_id: userId,
        attempt_id: attempt.id,
        question_id: row.questionId,
        selected_option_id: row.selectedOptionId,
        is_correct: row.isCorrect,
        points_awarded: row.pointsAwarded,
      },
      { onConflict: "attempt_id,question_id" },
    );

    if (ansErr) {
      return {
        ok: false,
        message: "Não foi possível gravar a correção das respostas no servidor.",
      };
    }
  }

  // 6. Atomically finalize attempt (`.eq("status", "in_progress")` prevents double-submit races)
  const nowIso = new Date().toISOString();
  const startedMs = Date.parse(attempt.started_at);
  const durationSeconds = Number.isNaN(startedMs)
    ? 0
    : Math.max(0, Math.round((Date.now() - startedMs) / 1000));

  const { data: finalizedRow, error: finalizeErr } = await supabase
    .from("assessment_attempts")
    .update({
      status: "submitted",
      total_questions: graded.totalQuestions,
      correct_count: graded.correctCount,
      earned_points: graded.earnedPoints,
      max_points: graded.maxPoints,
      score_percent: graded.scorePercent,
      passed: graded.passed,
      submitted_at: nowIso,
      duration_seconds: durationSeconds,
      feedback_summary: graded.feedbackSummary,
    })
    .eq("id", attempt.id)
    .eq("user_id", userId)
    .eq("status", "in_progress")
    .select("id");

  if (finalizeErr || !finalizedRow || finalizedRow.length === 0) {
    return {
      ok: false,
      message:
        "Esta tentativa já foi finalizada simultaneamente em outra requisição. Atualize a página para ver o resultado.",
    };
  }

  // 7. Synchronize Roadmap progress cleanly (single source of truth)
  const wasCompleted = currentTopicStatus === "completed";

  if (graded.passed) {
    const [mandatoryRes, passedAttemptsRes, existingTpRes] = await Promise.all([
      supabase
        .from("assessments")
        .select("id")
        .eq("user_id", userId)
        .eq("topic_id", attempt.topic_id)
        .eq("status", "published")
        .eq("is_mandatory", true)
        .is("archived_at", null),
      supabase
        .from("assessment_attempts")
        .select("assessment_id")
        .eq("user_id", userId)
        .eq("topic_id", attempt.topic_id)
        .eq("status", "submitted")
        .eq("passed", true),
      supabase
        .from("topic_progress")
        .select("started_at, assessment_passed_at")
        .eq("user_id", userId)
        .eq("topic_id", attempt.topic_id)
        .maybeSingle(),
    ]);

    const mandatoryIds = (mandatoryRes.data ?? []).map((r) => r.id);
    const passedIds = new Set(
      (passedAttemptsRes.data ?? []).map((r) => r.assessment_id),
    );
    const allMandatoryPassed =
      mandatoryIds.length === 0 ||
      areMandatoryAssessmentsPassed(mandatoryIds, passedIds);

    await supabase
      .from("topic_progress")
      .update({
        started_at: existingTpRes.data?.started_at ?? nowIso,
        ...(allMandatoryPassed
          ? {
              assessment_passed: true,
              assessment_passed_at: existingTpRes.data?.assessment_passed_at ?? nowIso,
            }
          : {}),
      })
      .eq("user_id", userId)
      .eq("topic_id", attempt.topic_id);
  } else {
    // Reprovação NUNCA marca assessment_passed como true nem conclui o tópico
    await supabase
      .from("topic_progress")
      .update({ started_at: nowIso })
      .eq("user_id", userId)
      .eq("topic_id", attempt.topic_id)
      .is("started_at", null);
  }

  const statusesAfter = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const nextTopicStatus = statusesAfter.get(attempt.topic_id) ?? currentTopicStatus;
  const unlockedDependents = !wasCompleted && nextTopicStatus === "completed";

  revalidateAssessmentRoutes();

  const message =
    graded.passed && unlockedDependents
      ? `Aprovado com ${graded.scorePercent}%! Todos os critérios do tópico foram cumpridos e os próximos cursos no Roadmap foram desbloqueados.`
      : graded.passed
        ? `Aprovado com ${graded.scorePercent}% (${graded.earnedPoints}/${graded.maxPoints} pts). Avaliação registrada no progresso do tópico.`
        : `Tentativa corrigida: ${graded.scorePercent}% (mínimo exigido: ${attempt.passing_score_percent}%). Revise as explicações abaixo antes de tentar novamente.`;

  return {
    ok: true,
    message,
    data: {
      scorePercent: graded.scorePercent,
      passed: graded.passed,
      earnedPoints: graded.earnedPoints,
      maxPoints: graded.maxPoints,
      correctCount: graded.correctCount,
      totalQuestions: graded.totalQuestions,
      topicStatus: nextTopicStatus,
      unlockedDependents,
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Practical Lab Submissions & Evaluation Actions
// ---------------------------------------------------------------------------

export async function submitActivityAction(input: {
  roadmapId: string;
  activityId: string;
  responseMarkdown: string;
  checklistConfirmations: string[];
  evidenceFiles: ActivityEvidenceFile[];
}): Promise<
  AssessmentActionResult<{ submissionId: string; submissionNumber: number }>
> {
  const parsed = submitActivitySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ??
        "Revise o relatório e as evidências da atividade prática antes de enviar.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;
  const { supabase, userId } = auth;
  const {
    roadmapId,
    activityId,
    responseMarkdown,
    checklistConfirmations,
    evidenceFiles,
  } = parsed.data;

  // Strictly verify every attached Storage path belongs to this authenticated user
  for (const file of evidenceFiles) {
    if (!isOwnedEvidencePath(file.path, userId)) {
      return {
        ok: false,
        message: "Caminho de evidência inválido ou não autorizado para este usuário.",
      };
    }
  }

  const { data: activity } = await supabase
    .from("activities")
    .select("id, topic_id, allow_resubmission, status, archived_at")
    .eq("id", activityId)
    .eq("user_id", userId)
    .eq("status", "published")
    .is("archived_at", null)
    .maybeSingle();

  if (!activity) {
    return { ok: false, message: "Atividade prática publicada não encontrada." };
  }

  const statuses = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const topicStatus = statuses.get(activity.topic_id);

  if (!topicStatus || topicStatus === "locked") {
    return {
      ok: false,
      message:
        "Este tópico está bloqueado por pré-requisitos pendentes. Conclua os pré-requisitos antes de enviar a entrega prática.",
    };
  }

  const { data: existingSubs } = await supabase
    .from("activity_submissions")
    .select("submission_number")
    .eq("user_id", userId)
    .eq("activity_id", activity.id)
    .order("submission_number", { ascending: false })
    .limit(1);

  const latestNumber = existingSubs?.[0]?.submission_number ?? 0;
  if (latestNumber > 0 && !activity.allow_resubmission) {
    return {
      ok: false,
      message: "Esta atividade não permite novas submissões após a entrega inicial.",
    };
  }

  const nextNumber = latestNumber + 1;
  const nowIso = new Date().toISOString();

  const { data: inserted, error: insertErr } = await supabase
    .from("activity_submissions")
    .insert({
      user_id: userId,
      activity_id: activity.id,
      topic_id: activity.topic_id,
      submission_number: nextNumber,
      response_markdown: responseMarkdown,
      evidence_files: evidenceFiles as unknown as NonNullable<Json>,
      checklist_confirmations: checklistConfirmations as unknown as NonNullable<Json>,
      status: "submitted",
      submitted_at: nowIso,
    })
    .select("id")
    .single();

  if (insertErr || !inserted) {
    return {
      ok: false,
      message: "Não foi possível registrar a entrega da atividade prática.",
    };
  }

  await supabase
    .from("topic_progress")
    .update({ started_at: nowIso })
    .eq("user_id", userId)
    .eq("topic_id", activity.topic_id)
    .is("started_at", null);

  await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  revalidateAssessmentRoutes();

  return {
    ok: true,
    message: `Entrega #${nextNumber} registrada com sucesso. Agora realize a revisão pelos critérios oficiais para aprovar ou solicitar ajustes.`,
    data: { submissionId: inserted.id, submissionNumber: nextNumber },
  };
}

export async function reviewActivitySubmissionAction(input: {
  roadmapId: string;
  submissionId: string;
  decision: "approved" | "revision_requested";
  evaluatorFeedback: string;
}): Promise<
  AssessmentActionResult<{
    topicStatus: TopicStatus;
    activityCompleted: boolean;
    unlockedDependents: boolean;
  }>
> {
  const parsed = reviewActivitySubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ??
        "Informe uma decisão e feedback objetivo para avaliar a entrega.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;
  const { supabase, userId } = auth;
  const { roadmapId, submissionId, decision, evaluatorFeedback } = parsed.data;

  const { data: submission } = await supabase
    .from("activity_submissions")
    .select("id, activity_id, topic_id, status")
    .eq("id", submissionId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!submission) {
    return { ok: false, message: "Entrega prática não encontrada." };
  }

  const statusesBefore = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const currentTopicStatus = statusesBefore.get(submission.topic_id);

  if (!currentTopicStatus || currentTopicStatus === "locked") {
    return {
      ok: false,
      message:
        "Este tópico está bloqueado por pré-requisitos. Não é possível aprovar a atividade.",
    };
  }

  const nowIso = new Date().toISOString();
  const { error: updateErr } = await supabase
    .from("activity_submissions")
    .update({
      status: decision,
      evaluator_feedback: evaluatorFeedback,
      reviewed_at: nowIso,
    })
    .eq("id", submission.id)
    .eq("user_id", userId);

  if (updateErr) {
    return { ok: false, message: "Não foi possível salvar a revisão da entrega." };
  }

  // Recompute whether all mandatory published activities for this topic now have an approved submission
  const [mandatoryActsRes, approvedSubsRes, existingTpRes] = await Promise.all([
    supabase
      .from("activities")
      .select("id")
      .eq("user_id", userId)
      .eq("topic_id", submission.topic_id)
      .eq("status", "published")
      .eq("is_mandatory", true)
      .is("archived_at", null),
    supabase
      .from("activity_submissions")
      .select("activity_id")
      .eq("user_id", userId)
      .eq("topic_id", submission.topic_id)
      .eq("status", "approved"),
    supabase
      .from("topic_progress")
      .select("started_at, activity_completed_at")
      .eq("user_id", userId)
      .eq("topic_id", submission.topic_id)
      .maybeSingle(),
  ]);

  const mandatoryIds = (mandatoryActsRes.data ?? []).map((r) => r.id);
  const approvedIds = new Set((approvedSubsRes.data ?? []).map((r) => r.activity_id));
  const activityCompleted =
    mandatoryIds.length === 0
      ? decision === "approved"
      : areMandatoryActivitiesApproved(mandatoryIds, approvedIds);

  await supabase
    .from("topic_progress")
    .update({
      started_at: existingTpRes.data?.started_at ?? nowIso,
      activity_completed: activityCompleted,
      activity_completed_at: activityCompleted
        ? (existingTpRes.data?.activity_completed_at ?? nowIso)
        : null,
    })
    .eq("user_id", userId)
    .eq("topic_id", submission.topic_id);

  const wasCompleted = currentTopicStatus === "completed";
  const statusesAfter = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const nextTopicStatus = statusesAfter.get(submission.topic_id) ?? currentTopicStatus;
  const unlockedDependents = !wasCompleted && nextTopicStatus === "completed";

  revalidateAssessmentRoutes();

  const message =
    decision === "approved" && unlockedDependents
      ? "Atividade prática aprovada! Todos os critérios do tópico foram atendidos e os dependentes foram liberados no Roadmap."
      : decision === "approved" && nextTopicStatus === "awaiting_assessment"
        ? "Atividade prática aprovada! O tópico agora está pronto para a avaliação teórica obrigatória."
        : decision === "approved"
          ? "Atividade prática aprovada e registrada no progresso do tópico."
          : "Revisão solicitada registrada. Você pode enviar uma nova submissão preservando o histórico anterior.";

  return {
    ok: true,
    message,
    data: {
      topicStatus: nextTopicStatus,
      activityCompleted,
      unlockedDependents,
    },
  };
}
