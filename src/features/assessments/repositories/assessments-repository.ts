import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database.types";
import {
  getPrimaryRoadmapViewModel,
  getRoadmapViewModel,
} from "@/features/roadmaps/repositories/roadmap-repository";
import type { TopicDifficulty } from "@/features/roadmaps/domain/types";
import { parseStringArrayJson } from "@/features/study/domain/markdown";
import type { ContentStatus } from "@/features/study/domain/types";
import { parseEvidenceFilesJson } from "@/features/assessments/domain/evidence";
import {
  buildSubmittedAttemptQuestionReviews,
  calculatePassRatePercent,
  stripAnswerKeyForActiveAttempt,
} from "@/features/assessments/domain/grading";
import type {
  ActivityLabViewModel,
  ActivityRecord,
  ActivitySubmissionRecord,
  ActivitySubmissionStatus,
  AssessmentAttemptRecord,
  AssessmentAttemptStatus,
  AssessmentRecord,
  AssessmentRunnerViewModel,
  AssessmentsHubViewModel,
  HubActivityItem,
  HubAssessmentItem,
  HubHistoryEntry,
  QuestionType,
  ServerQuestionOptionRecord,
  ServerQuestionRecord,
  SubmittedAttemptReview,
  TopicPracticeAndAssessmentSummary,
} from "@/features/assessments/domain/types";
import { SUBMISSION_STATUS_META } from "@/features/assessments/domain/types";

function toActivityRecord(row: Tables<"activities">): ActivityRecord {
  return {
    ...row,
    difficulty: row.difficulty as TopicDifficulty,
    status: row.status as ContentStatus,
    learning_objectives: parseStringArrayJson(row.learning_objectives),
    prerequisites_notes: parseStringArrayJson(row.prerequisites_notes),
    tools_required: parseStringArrayJson(row.tools_required),
    procedure_steps: parseStringArrayJson(row.procedure_steps),
    evaluation_criteria: parseStringArrayJson(row.evaluation_criteria),
    required_evidences: parseStringArrayJson(row.required_evidences),
  };
}

function toActivitySubmissionRecord(
  row: Tables<"activity_submissions">,
): ActivitySubmissionRecord {
  return {
    ...row,
    status: row.status as ActivitySubmissionStatus,
    evidence_files: parseEvidenceFilesJson(row.evidence_files),
    checklist_confirmations: parseStringArrayJson(row.checklist_confirmations),
  };
}

function toAssessmentRecord(row: Tables<"assessments">): AssessmentRecord {
  return {
    ...row,
    status: row.status as ContentStatus,
  };
}

function toServerQuestionRecord(row: Tables<"questions">): ServerQuestionRecord {
  return {
    id: row.id,
    user_id: row.user_id,
    assessment_id: row.assessment_id,
    question_type: row.question_type as QuestionType,
    prompt: row.prompt,
    explanation: row.explanation,
    difficulty: row.difficulty as TopicDifficulty,
    points: row.points,
    sort_order: row.sort_order,
    archived_at: row.archived_at,
  };
}

function toAssessmentAttemptRecord(
  row: Tables<"assessment_attempts">,
): AssessmentAttemptRecord {
  return {
    ...row,
    status: row.status as AssessmentAttemptStatus,
  };
}

/**
 * Lightweight per-topic summary of published activities and assessments,
 * used by `/estudos/[slug]`, `/roadmap`, and `/cursos`.
 */
export async function getTopicPracticeAndAssessmentByTopicId(
  userId: string,
): Promise<Record<string, TopicPracticeAndAssessmentSummary>> {
  const supabase = await createSupabaseServerClient();

  const [activitiesRes, submissionsRes, assessmentsRes, questionsRes, attemptsRes] =
    await Promise.all([
      supabase
        .from("activities")
        .select(
          "id, topic_id, slug, title, difficulty, estimated_minutes, is_mandatory, sort_order",
        )
        .eq("user_id", userId)
        .eq("status", "published")
        .is("archived_at", null)
        .order("sort_order", { ascending: true }),
      supabase
        .from("activity_submissions")
        .select("activity_id, status, submission_number")
        .eq("user_id", userId)
        .order("submission_number", { ascending: false }),
      supabase
        .from("assessments")
        .select(
          "id, topic_id, slug, title, passing_score_percent, estimated_minutes, is_mandatory",
        )
        .eq("user_id", userId)
        .eq("status", "published")
        .is("archived_at", null),
      supabase
        .from("questions")
        .select("id, assessment_id")
        .eq("user_id", userId)
        .is("archived_at", null),
      supabase
        .from("assessment_attempts")
        .select("assessment_id, status, score_percent, passed, attempt_number")
        .eq("user_id", userId)
        .order("attempt_number", { ascending: false }),
    ]);

  const submissionsByActivity = new Map<
    string,
    Array<{ status: ActivitySubmissionStatus; submission_number: number }>
  >();
  for (const row of submissionsRes.data ?? []) {
    const list = submissionsByActivity.get(row.activity_id) ?? [];
    list.push({
      status: row.status as ActivitySubmissionStatus,
      submission_number: row.submission_number,
    });
    submissionsByActivity.set(row.activity_id, list);
  }

  const questionCountByAssessment = new Map<string, number>();
  for (const row of questionsRes.data ?? []) {
    questionCountByAssessment.set(
      row.assessment_id,
      (questionCountByAssessment.get(row.assessment_id) ?? 0) + 1,
    );
  }

  const attemptsByAssessment = new Map<
    string,
    Array<{
      status: AssessmentAttemptStatus;
      score_percent: number;
      passed: boolean;
      attempt_number: number;
    }>
  >();
  for (const row of attemptsRes.data ?? []) {
    const list = attemptsByAssessment.get(row.assessment_id) ?? [];
    list.push({
      status: row.status as AssessmentAttemptStatus,
      score_percent: row.score_percent,
      passed: row.passed,
      attempt_number: row.attempt_number,
    });
    attemptsByAssessment.set(row.assessment_id, list);
  }

  const summaryMap: Record<string, TopicPracticeAndAssessmentSummary> = {};
  const ensureTopic = (topicId: string) => {
    if (!summaryMap[topicId]) {
      summaryMap[topicId] = { topicId, activities: [], assessments: [] };
    }
    return summaryMap[topicId]!;
  };

  for (const act of activitiesRes.data ?? []) {
    const subs = submissionsByActivity.get(act.id) ?? [];
    ensureTopic(act.topic_id).activities.push({
      id: act.id,
      slug: act.slug,
      title: act.title,
      difficulty: act.difficulty as TopicDifficulty,
      estimatedMinutes: act.estimated_minutes,
      isMandatory: act.is_mandatory,
      submissionsCount: subs.length,
      latestStatus: subs[0]?.status ?? null,
      approved: subs.some((s) => s.status === "approved"),
    });
  }

  for (const asmt of assessmentsRes.data ?? []) {
    const atts = attemptsByAssessment.get(asmt.id) ?? [];
    const submitted = atts.filter((a) => a.status === "submitted");
    const bestScore =
      submitted.length > 0 ? Math.max(...submitted.map((a) => a.score_percent)) : null;
    ensureTopic(asmt.topic_id).assessments.push({
      id: asmt.id,
      slug: asmt.slug,
      title: asmt.title,
      passingScorePercent: asmt.passing_score_percent,
      estimatedMinutes: asmt.estimated_minutes,
      questionsCount: questionCountByAssessment.get(asmt.id) ?? 0,
      isMandatory: asmt.is_mandatory,
      attemptsCount: submitted.length,
      hasInProgressAttempt: atts.some((a) => a.status === "in_progress"),
      bestScorePercent: bestScore,
      latestScorePercent: submitted[0]?.score_percent ?? null,
      passed: submitted.some((a) => a.passed),
    });
  }

  return summaryMap;
}

/**
 * Full Hub view model for `/avaliacoes`.
 */
export async function getAssessmentsHubViewModel(
  userId: string,
): Promise<AssessmentsHubViewModel | null> {
  const roadmapVm = await getPrimaryRoadmapViewModel(userId);
  if (!roadmapVm) return null;

  const supabase = await createSupabaseServerClient();
  const [
    activitiesRes,
    submissionsRes,
    assessmentsRes,
    questionsRes,
    attemptsRes,
    answersRes,
  ] = await Promise.all([
    supabase
      .from("activities")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "published")
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("activity_submissions")
      .select("*")
      .eq("user_id", userId)
      .order("submitted_at", { ascending: false }),
    supabase
      .from("assessments")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "published")
      .is("archived_at", null)
      .order("created_at", { ascending: true }),
    supabase
      .from("questions")
      .select("id, assessment_id, points")
      .eq("user_id", userId)
      .is("archived_at", null),
    supabase
      .from("assessment_attempts")
      .select("*")
      .eq("user_id", userId)
      .order("started_at", { ascending: false }),
    supabase.from("attempt_answers").select("attempt_id").eq("user_id", userId),
  ]);

  const activities = (activitiesRes.data ?? []).map(toActivityRecord);
  const submissions = (submissionsRes.data ?? []).map(toActivitySubmissionRecord);
  const assessments = (assessmentsRes.data ?? []).map(toAssessmentRecord);
  const attempts = (attemptsRes.data ?? []).map(toAssessmentAttemptRecord);

  const answersCountByAttempt = new Map<string, number>();
  for (const row of answersRes.data ?? []) {
    answersCountByAttempt.set(
      row.attempt_id,
      (answersCountByAttempt.get(row.attempt_id) ?? 0) + 1,
    );
  }

  const questionMetaByAssessment = new Map<
    string,
    { count: number; maxPoints: number }
  >();
  for (const row of questionsRes.data ?? []) {
    const prev = questionMetaByAssessment.get(row.assessment_id) ?? {
      count: 0,
      maxPoints: 0,
    };
    questionMetaByAssessment.set(row.assessment_id, {
      count: prev.count + 1,
      maxPoints: prev.maxPoints + row.points,
    });
  }

  const submissionsByActivity = new Map<string, ActivitySubmissionRecord[]>();
  for (const sub of submissions) {
    const list = submissionsByActivity.get(sub.activity_id) ?? [];
    list.push(sub);
    submissionsByActivity.set(sub.activity_id, list);
  }

  const attemptsByAssessment = new Map<string, AssessmentAttemptRecord[]>();
  for (const att of attempts) {
    const list = attemptsByAssessment.get(att.assessment_id) ?? [];
    list.push(att);
    attemptsByAssessment.set(att.assessment_id, list);
  }

  const orderIndex = new Map(roadmapVm.topologicalOrder.map((id, idx) => [id, idx]));

  const hubAssessments: HubAssessmentItem[] = assessments
    .filter((asmt) => Boolean(roadmapVm.topicsById[asmt.topic_id]))
    .sort(
      (a, b) =>
        (orderIndex.get(a.topic_id) ?? 999) - (orderIndex.get(b.topic_id) ?? 999),
    )
    .map((asmt) => {
      const topicVm = roadmapVm.topicsById[asmt.topic_id]!;
      const attList = attemptsByAssessment.get(asmt.id) ?? [];
      const inProgress = attList.find((a) => a.status === "in_progress") ?? null;
      const submitted = attList.filter((a) => a.status === "submitted");
      const qMeta = questionMetaByAssessment.get(asmt.id) ?? {
        count: 0,
        maxPoints: 0,
      };
      const bestScorePercent =
        submitted.length > 0
          ? Math.max(...submitted.map((a) => a.score_percent))
          : null;

      return {
        assessment: asmt,
        topicId: topicVm.topic.id,
        topicCode: topicVm.topic.code,
        topicSlug: topicVm.topic.slug,
        topicTitle: topicVm.topic.title,
        moduleCode: topicVm.moduleCode,
        moduleTitle: topicVm.moduleTitle,
        topicStatus: topicVm.status,
        pendingPrerequisiteCodes: topicVm.pendingPrerequisites.map((p) => p.code),
        questionsCount: qMeta.count,
        maxPoints: qMeta.maxPoints,
        attemptsCount: submitted.length,
        inProgressAttemptId: inProgress?.id ?? null,
        inProgressAnsweredCount: inProgress
          ? (answersCountByAttempt.get(inProgress.id) ?? 0)
          : 0,
        bestScorePercent,
        latestAttempt: submitted[0] ?? null,
        passed: submitted.some((a) => a.passed),
      };
    });

  const hubActivities: HubActivityItem[] = activities
    .filter((act) => Boolean(roadmapVm.topicsById[act.topic_id]))
    .sort((a, b) => {
      const orderDiff =
        (orderIndex.get(a.topic_id) ?? 999) - (orderIndex.get(b.topic_id) ?? 999);
      if (orderDiff !== 0) return orderDiff;
      return a.sort_order - b.sort_order;
    })
    .map((act) => {
      const topicVm = roadmapVm.topicsById[act.topic_id]!;
      const subList = submissionsByActivity.get(act.id) ?? [];
      return {
        activity: act,
        topicId: topicVm.topic.id,
        topicCode: topicVm.topic.code,
        topicSlug: topicVm.topic.slug,
        topicTitle: topicVm.topic.title,
        moduleCode: topicVm.moduleCode,
        moduleTitle: topicVm.moduleTitle,
        topicStatus: topicVm.status,
        pendingPrerequisiteCodes: topicVm.pendingPrerequisites.map((p) => p.code),
        submissionsCount: subList.length,
        latestSubmission: subList[0] ?? null,
        approved: subList.some((s) => s.status === "approved"),
      };
    });

  const assessmentById = new Map(assessments.map((a) => [a.id, a]));
  const activityById = new Map(activities.map((a) => [a.id, a]));

  const recentHistory: HubHistoryEntry[] = [];

  for (const att of attempts) {
    if (att.status !== "submitted") continue;
    const asmt = assessmentById.get(att.assessment_id);
    const topicVm = roadmapVm.topicsById[att.topic_id];
    if (!asmt || !topicVm) continue;

    recentHistory.push({
      id: `att-${att.id}`,
      kind: "assessment_attempt",
      title: `${asmt.title} (Tentativa #${att.attempt_number})`,
      href: `/avaliacoes/provas/${encodeURIComponent(asmt.slug)}`,
      topicCode: topicVm.topic.code,
      moduleCode: topicVm.moduleCode,
      timestamp: att.submitted_at ?? att.updated_at,
      statusLabel: att.passed
        ? `Aprovado · ${att.score_percent}%`
        : `Reprovado · ${att.score_percent}%`,
      statusVariant: att.passed ? "success" : "danger",
      detail: `${att.correct_count}/${att.total_questions} acertos (${att.earned_points}/${att.max_points} pts)`,
    });
  }

  for (const sub of submissions) {
    const act = activityById.get(sub.activity_id);
    const topicVm = roadmapVm.topicsById[sub.topic_id];
    if (!act || !topicVm) continue;

    const meta = SUBMISSION_STATUS_META[sub.status];
    recentHistory.push({
      id: `sub-${sub.id}`,
      kind: "activity_submission",
      title: `${act.title} (Entrega #${sub.submission_number})`,
      href: `/avaliacoes/laboratorios/${encodeURIComponent(act.slug)}`,
      topicCode: topicVm.topic.code,
      moduleCode: topicVm.moduleCode,
      timestamp: sub.reviewed_at ?? sub.submitted_at,
      statusLabel: meta.label,
      statusVariant: meta.variant,
      detail: `${sub.evidence_files.length} evidência(s) anexada(s)`,
    });
  }

  recentHistory.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  const activitiesCountByTopic = new Map<string, number>();
  for (const act of activities) {
    activitiesCountByTopic.set(
      act.topic_id,
      (activitiesCountByTopic.get(act.topic_id) ?? 0) + 1,
    );
  }
  const assessmentsCountByTopic = new Map<string, number>();
  for (const asmt of assessments) {
    assessmentsCountByTopic.set(
      asmt.topic_id,
      (assessmentsCountByTopic.get(asmt.topic_id) ?? 0) + 1,
    );
  }

  const topicProgressOverview = roadmapVm.topologicalOrder
    .map((id) => roadmapVm.topicsById[id])
    .filter((vm): vm is NonNullable<typeof vm> => Boolean(vm))
    .map((vm) => ({
      topicId: vm.topic.id,
      topicCode: vm.topic.code,
      topicSlug: vm.topic.slug,
      topicTitle: vm.topic.title,
      moduleCode: vm.moduleCode,
      status: vm.status,
      requireTheory: vm.criteria.requireTheory,
      theoryCompleted: vm.criteria.theoryCompleted,
      requireActivity: vm.criteria.requireActivity,
      activityCompleted: vm.criteria.activityCompleted,
      requireAssessment: vm.criteria.requireAssessment,
      assessmentPassed: vm.criteria.assessmentPassed,
      publishedActivitiesCount: activitiesCountByTopic.get(vm.topic.id) ?? 0,
      publishedAssessmentsCount: assessmentsCountByTopic.get(vm.topic.id) ?? 0,
    }));

  const submittedAttempts = attempts.filter((a) => a.status === "submitted");

  return {
    roadmapId: roadmapVm.roadmap.id,
    roadmapSlug: roadmapVm.roadmap.slug,
    roadmapTitle: roadmapVm.roadmap.title,
    stages: roadmapVm.modules.map((m) => ({
      code: m.module.code,
      title: m.module.title,
    })),
    kpis: {
      publishedAssessments: hubAssessments.length,
      passedAssessments: hubAssessments.filter((a) => a.passed).length,
      publishedActivities: hubActivities.length,
      approvedActivities: hubActivities.filter((a) => a.approved).length,
      inProgressAttempts: hubAssessments.filter((a) => a.inProgressAttemptId !== null)
        .length,
      totalSubmittedAttempts: submittedAttempts.length,
      passRatePercent: calculatePassRatePercent(attempts),
      awaitingAssessmentTopics: roadmapVm.summary.awaitingAssessmentTopics,
    },
    assessments: hubAssessments,
    activities: hubActivities,
    recentHistory: recentHistory.slice(0, 15),
    topicProgressOverview,
  };
}

/**
 * Loads an assessment runner view model.
 * SECURITY INVARIANT: `is_correct` and `explanation` are NEVER returned for active attempts;
 * they are exclusively projected into `submittedReviews` for attempts with `status === 'submitted'`.
 */
export async function getAssessmentRunnerViewModel(
  userId: string,
  assessmentSlug: string,
  roadmapSlug?: string,
): Promise<AssessmentRunnerViewModel | null> {
  const supabase = await createSupabaseServerClient();

  const { data: assessmentRow } = await supabase
    .from("assessments")
    .select("*")
    .eq("user_id", userId)
    .eq("slug", assessmentSlug)
    .eq("status", "published")
    .is("archived_at", null)
    .maybeSingle();

  if (!assessmentRow) return null;

  const { data: topicRow } = await supabase
    .from("topics")
    .select("roadmap_id")
    .eq("id", assessmentRow.topic_id)
    .eq("user_id", userId)
    .is("archived_at", null)
    .maybeSingle();

  if (!topicRow) return null;

  const roadmapVm = await getRoadmapViewModel(userId, {
    roadmapId: roadmapSlug ? undefined : topicRow.roadmap_id,
    slug: roadmapSlug,
  });
  if (!roadmapVm) return null;

  const topicVm = roadmapVm.topicsById[assessmentRow.topic_id];
  if (!topicVm) return null;

  const [questionsRes, attemptsRes] = await Promise.all([
    supabase
      .from("questions")
      .select("*")
      .eq("user_id", userId)
      .eq("assessment_id", assessmentRow.id)
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("assessment_attempts")
      .select("*")
      .eq("user_id", userId)
      .eq("assessment_id", assessmentRow.id)
      .order("attempt_number", { ascending: false }),
  ]);

  const serverQuestions = (questionsRes.data ?? []).map(toServerQuestionRecord);
  const questionIds = serverQuestions.map((q) => q.id);

  const optionsRes =
    questionIds.length > 0
      ? await supabase
          .from("question_options")
          .select("*")
          .eq("user_id", userId)
          .in("question_id", questionIds)
          .order("sort_order", { ascending: true })
      : { data: [] };

  const optionsByQuestionId = new Map<string, ServerQuestionOptionRecord[]>();
  for (const opt of optionsRes.data ?? []) {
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

  const attempts = (attemptsRes.data ?? []).map(toAssessmentAttemptRecord);
  const attemptIds = attempts.map((a) => a.id);

  const answersRes =
    attemptIds.length > 0
      ? await supabase
          .from("attempt_answers")
          .select("*")
          .eq("user_id", userId)
          .in("attempt_id", attemptIds)
      : { data: [] };

  const answersByAttemptId = new Map<
    string,
    Map<
      string,
      { selected_option_id: string; is_correct: boolean; points_awarded: number }
    >
  >();
  for (const ans of answersRes.data ?? []) {
    const map = answersByAttemptId.get(ans.attempt_id) ?? new Map();
    map.set(ans.question_id, {
      selected_option_id: ans.selected_option_id,
      is_correct: ans.is_correct,
      points_awarded: ans.points_awarded,
    });
    answersByAttemptId.set(ans.attempt_id, map);
  }

  const inProgressAttempt = attempts.find((a) => a.status === "in_progress") ?? null;
  let activeAttempt: AssessmentRunnerViewModel["activeAttempt"] = null;

  if (inProgressAttempt) {
    const savedMap = answersByAttemptId.get(inProgressAttempt.id) ?? new Map();
    const savedAnswers: Record<string, string> = {};
    for (const [qId, val] of savedMap.entries()) {
      savedAnswers[qId] = val.selected_option_id;
    }

    activeAttempt = {
      attempt: inProgressAttempt,
      // Strictly stripped: ZERO is_correct and ZERO explanation sent to client!
      questions: stripAnswerKeyForActiveAttempt(serverQuestions, optionsByQuestionId),
      savedAnswers,
    };
  }

  const submittedAttempts = attempts.filter((a) => a.status === "submitted");
  const submittedReviews: SubmittedAttemptReview[] = submittedAttempts.map((att) => ({
    attempt: att,
    questions: buildSubmittedAttemptQuestionReviews({
      questions: serverQuestions,
      optionsByQuestionId,
      answersByQuestionId: answersByAttemptId.get(att.id) ?? new Map(),
    }),
  }));

  const maxPoints = serverQuestions.reduce((acc, q) => acc + q.points, 0);
  const bestScorePercent =
    submittedAttempts.length > 0
      ? Math.max(...submittedAttempts.map((a) => a.score_percent))
      : null;

  return {
    roadmapId: roadmapVm.roadmap.id,
    roadmapSlug: roadmapVm.roadmap.slug,
    roadmapTitle: roadmapVm.roadmap.title,
    topicVm,
    assessment: toAssessmentRecord(assessmentRow),
    questionsCount: serverQuestions.length,
    maxPoints,
    activeAttempt,
    submittedReviews,
    bestScorePercent,
    hasPassed: submittedAttempts.some((a) => a.passed),
  };
}

/**
 * Loads a practical laboratory activity view model with full submission history.
 */
export async function getActivityLabViewModel(
  userId: string,
  activitySlug: string,
  roadmapSlug?: string,
): Promise<ActivityLabViewModel | null> {
  const supabase = await createSupabaseServerClient();

  const { data: activityRow } = await supabase
    .from("activities")
    .select("*")
    .eq("user_id", userId)
    .eq("slug", activitySlug)
    .eq("status", "published")
    .is("archived_at", null)
    .maybeSingle();

  if (!activityRow) return null;

  const { data: topicRow } = await supabase
    .from("topics")
    .select("roadmap_id")
    .eq("id", activityRow.topic_id)
    .eq("user_id", userId)
    .is("archived_at", null)
    .maybeSingle();

  if (!topicRow) return null;

  const roadmapVm = await getRoadmapViewModel(userId, {
    roadmapId: roadmapSlug ? undefined : topicRow.roadmap_id,
    slug: roadmapSlug,
  });
  if (!roadmapVm) return null;

  const topicVm = roadmapVm.topicsById[activityRow.topic_id];
  if (!topicVm) return null;

  const { data: submissionsRows } = await supabase
    .from("activity_submissions")
    .select("*")
    .eq("user_id", userId)
    .eq("activity_id", activityRow.id)
    .order("submission_number", { ascending: false });

  const activity = toActivityRecord(activityRow);
  const submissions = (submissionsRows ?? []).map(toActivitySubmissionRecord);
  const hasApprovedSubmission = submissions.some((s) => s.status === "approved");
  const canSubmitNew =
    topicVm.status !== "locked" &&
    (submissions.length === 0 || activity.allow_resubmission);

  return {
    roadmapId: roadmapVm.roadmap.id,
    roadmapSlug: roadmapVm.roadmap.slug,
    roadmapTitle: roadmapVm.roadmap.title,
    topicVm,
    activity,
    submissions,
    hasApprovedSubmission,
    canSubmitNew,
  };
}

export interface DashboardRecentAssessmentActivity {
  id: string;
  kind: "completion" | "assessment";
  actionText: string;
  targetTitle: string;
  relativeTime: string;
}

function formatRecentDateLabel(iso: string): string {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/**
 * Fetches real recent submitted assessment attempts and lab submissions for
 * the Dashboard "Atividades Recentes" card. Returns an empty array when the
 * user has not completed any attempts or lab deliveries yet.
 */
export async function getRecentAssessmentAndLabActivities(
  userId: string,
  limit = 5,
): Promise<DashboardRecentAssessmentActivity[]> {
  const supabase = await createSupabaseServerClient();

  const [{ data: attemptsRows }, { data: submissionsRows }] = await Promise.all([
    supabase
      .from("assessment_attempts")
      .select("id, assessment_id, attempt_number, score_percent, passed, submitted_at")
      .eq("user_id", userId)
      .eq("status", "submitted")
      .order("submitted_at", { ascending: false })
      .limit(limit),
    supabase
      .from("activity_submissions")
      .select("id, activity_id, submission_number, status, submitted_at, reviewed_at")
      .eq("user_id", userId)
      .order("submitted_at", { ascending: false })
      .limit(limit),
  ]);

  const attempts = attemptsRows ?? [];
  const submissions = submissionsRows ?? [];
  if (attempts.length === 0 && submissions.length === 0) return [];

  const assessmentIds = [...new Set(attempts.map((a) => a.assessment_id))];
  const activityIds = [...new Set(submissions.map((s) => s.activity_id))];

  const [asmtRes, actRes] = await Promise.all([
    assessmentIds.length > 0
      ? supabase
          .from("assessments")
          .select("id, title")
          .eq("user_id", userId)
          .in("id", assessmentIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string }> }),
    activityIds.length > 0
      ? supabase
          .from("activities")
          .select("id, title")
          .eq("user_id", userId)
          .in("id", activityIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string }> }),
  ]);

  const asmtTitleById = new Map((asmtRes.data ?? []).map((a) => [a.id, a.title]));
  const actTitleById = new Map((actRes.data ?? []).map((a) => [a.id, a.title]));

  const combined: Array<DashboardRecentAssessmentActivity & { sortTs: number }> = [];

  for (const att of attempts) {
    const title = asmtTitleById.get(att.assessment_id);
    if (!title) continue;
    const ts = att.submitted_at ?? new Date().toISOString();
    combined.push({
      id: `asmt-${att.id}`,
      kind: att.passed ? "completion" : "assessment",
      actionText: att.passed
        ? `Aprovação em avaliação (${att.score_percent ?? 0}%)`
        : `Avaliação realizada (${att.score_percent ?? 0}%)`,
      targetTitle: `${title} · #${att.attempt_number}`,
      relativeTime: formatRecentDateLabel(ts),
      sortTs: Date.parse(ts) || 0,
    });
  }

  for (const sub of submissions) {
    const title = actTitleById.get(sub.activity_id);
    if (!title) continue;
    const ts = sub.reviewed_at ?? sub.submitted_at;
    const status = sub.status as ActivitySubmissionStatus;
    combined.push({
      id: `lab-${sub.id}`,
      kind: status === "approved" ? "completion" : "assessment",
      actionText:
        status === "approved"
          ? "Laboratório prático aprovado"
          : status === "revision_requested"
            ? "Revisão solicitada em laboratório"
            : "Relatório de laboratório enviado",
      targetTitle: `${title} · Entrega #${sub.submission_number}`,
      relativeTime: formatRecentDateLabel(ts),
      sortTs: Date.parse(ts) || 0,
    });
  }

  return combined
    .sort((a, b) => b.sortTs - a.sortTs)
    .slice(0, limit)
    .map((entry) => ({
      id: entry.id,
      kind: entry.kind,
      actionText: entry.actionText,
      targetTitle: entry.targetTitle,
      relativeTime: entry.relativeTime,
    }));
}
