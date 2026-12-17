import type {
  AssessmentAttemptRecord,
  GradedQuestionReview,
  PublicAssessmentQuestion,
  ServerQuestionOptionRecord,
  ServerQuestionRecord,
} from "./types";

export interface SubmittedAnswerInput {
  questionId: string;
  selectedOptionId: string;
}

export interface GradedAnswerRow {
  questionId: string;
  selectedOptionId: string;
  isCorrect: boolean;
  pointsAwarded: number;
}

export interface GradingResult {
  ok: true;
  totalQuestions: number;
  correctCount: number;
  earnedPoints: number;
  maxPoints: number;
  scorePercent: number;
  passed: boolean;
  feedbackSummary: string;
  gradedAnswers: GradedAnswerRow[];
}

export interface GradingError {
  ok: false;
  message: string;
}

/**
 * Explicitly strips `is_correct` and `explanation` so active assessment payloads
 * sent to the browser never leak the answer key prior to submission.
 */
export function stripAnswerKeyForActiveAttempt(
  questions: readonly ServerQuestionRecord[],
  optionsByQuestionId: ReadonlyMap<string, readonly ServerQuestionOptionRecord[]>,
): PublicAssessmentQuestion[] {
  const orderedQuestions = [...questions]
    .filter((q) => q.archived_at === null)
    .sort((a, b) => a.sort_order - b.sort_order);

  return orderedQuestions.map((question) => {
    const rawOptions = [...(optionsByQuestionId.get(question.id) ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order,
    );

    return {
      id: question.id,
      question_type: question.question_type,
      prompt: question.prompt,
      difficulty: question.difficulty,
      points: question.points,
      sort_order: question.sort_order,
      options: rawOptions.map((opt) => ({
        id: opt.id,
        label: opt.label,
        option_text: opt.option_text,
        sort_order: opt.sort_order,
      })),
    };
  });
}

/**
 * Pure, authoritative server-side grading engine.
 * Computes correctness, points, percentage score, pass/fail status, and review summary
 * exclusively from authoritative database questions and options.
 */
export function gradeAssessmentSubmission(params: {
  questions: readonly ServerQuestionRecord[];
  optionsByQuestionId: ReadonlyMap<string, readonly ServerQuestionOptionRecord[]>;
  submittedAnswers: readonly SubmittedAnswerInput[];
  passingScorePercent: number;
}): GradingResult | GradingError {
  const activeQuestions = [...params.questions]
    .filter((q) => q.archived_at === null)
    .sort((a, b) => a.sort_order - b.sort_order);

  if (activeQuestions.length === 0) {
    return {
      ok: false,
      message: "Esta avaliação não possui questões ativas disponíveis para correção.",
    };
  }

  const answerByQuestionId = new Map<string, string>();
  for (const ans of params.submittedAnswers) {
    if (answerByQuestionId.has(ans.questionId)) {
      return {
        ok: false,
        message: "Foram detectadas respostas duplicadas para a mesma questão.",
      };
    }
    answerByQuestionId.set(ans.questionId, ans.selectedOptionId);
  }

  const activeQuestionIds = new Set(activeQuestions.map((q) => q.id));
  for (const qId of answerByQuestionId.keys()) {
    if (!activeQuestionIds.has(qId)) {
      return {
        ok: false,
        message: "Uma ou mais questões enviadas não pertencem a esta avaliação.",
      };
    }
  }

  if (answerByQuestionId.size < activeQuestions.length) {
    const missing = activeQuestions.length - answerByQuestionId.size;
    return {
      ok: false,
      message: `Responda todas as questões antes de finalizar (${missing} questão(ões) sem resposta).`,
    };
  }

  let correctCount = 0;
  let earnedPoints = 0;
  let maxPoints = 0;
  const gradedAnswers: GradedAnswerRow[] = [];

  for (const question of activeQuestions) {
    const selectedOptionId = answerByQuestionId.get(question.id);
    const options = params.optionsByQuestionId.get(question.id) ?? [];
    const selectedOption = options.find((opt) => opt.id === selectedOptionId);

    if (!selectedOptionId || !selectedOption) {
      return {
        ok: false,
        message: "Alternativa inválida identificada durante a validação no servidor.",
      };
    }

    maxPoints += question.points;
    const isCorrect = selectedOption.is_correct === true;
    const pointsAwarded = isCorrect ? question.points : 0;

    if (isCorrect) {
      correctCount += 1;
      earnedPoints += pointsAwarded;
    }

    gradedAnswers.push({
      questionId: question.id,
      selectedOptionId,
      isCorrect,
      pointsAwarded,
    });
  }

  const scorePercent = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : 0;
  const passed = scorePercent >= params.passingScorePercent;

  const feedbackSummary = passed
    ? `Aprovado com ${scorePercent}% (${earnedPoints}/${maxPoints} pts · ${correctCount}/${activeQuestions.length} acertos). Revise as explicações detalhadas abaixo para consolidar os conceitos.`
    : `Reprovado com ${scorePercent}% (${earnedPoints}/${maxPoints} pts · mínimo exigido: ${params.passingScorePercent}%). Revise as explicações das questões incorretas e as lições correspondentes antes de iniciar nova tentativa.`;

  return {
    ok: true,
    totalQuestions: activeQuestions.length,
    correctCount,
    earnedPoints,
    maxPoints,
    scorePercent,
    passed,
    feedbackSummary,
    gradedAnswers,
  };
}

/**
 * Builds detailed post-submission review records including answer key and explanations.
 * MUST ONLY be called for attempts whose status is strictly `'submitted'`.
 */
export function buildSubmittedAttemptQuestionReviews(params: {
  questions: readonly ServerQuestionRecord[];
  optionsByQuestionId: ReadonlyMap<string, readonly ServerQuestionOptionRecord[]>;
  answersByQuestionId: ReadonlyMap<
    string,
    { selected_option_id: string; is_correct: boolean; points_awarded: number }
  >;
}): GradedQuestionReview[] {
  const orderedQuestions = [...params.questions]
    .filter((q) => q.archived_at === null)
    .sort((a, b) => a.sort_order - b.sort_order);

  return orderedQuestions.map((question) => {
    const options = [...(params.optionsByQuestionId.get(question.id) ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order,
    );
    const answer = params.answersByQuestionId.get(question.id);
    const correctOption = options.find((opt) => opt.is_correct);

    return {
      questionId: question.id,
      questionType: question.question_type,
      prompt: question.prompt,
      difficulty: question.difficulty,
      points: question.points,
      explanation: question.explanation,
      selectedOptionId: answer?.selected_option_id ?? null,
      correctOptionId: correctOption?.id ?? null,
      isCorrect: Boolean(answer?.is_correct),
      pointsAwarded: answer?.points_awarded ?? 0,
      options: options.map((opt) => ({
        id: opt.id,
        label: opt.label,
        option_text: opt.option_text,
        is_correct: opt.is_correct,
      })),
    };
  });
}

/**
 * Calculates honest pass rate percentage over finalized (submitted) attempts.
 * Returns null when no attempt has been submitted yet.
 */
export function calculatePassRatePercent(
  attempts: readonly Pick<AssessmentAttemptRecord, "status" | "passed">[],
): number | null {
  const submitted = attempts.filter((att) => att.status === "submitted");
  if (submitted.length === 0) return null;
  const passedCount = submitted.filter((att) => att.passed).length;
  return Math.round((passedCount / submitted.length) * 100);
}

/**
 * Determines whether all mandatory published activities for a topic have been approved.
 */
export function areMandatoryActivitiesApproved(
  mandatoryActivityIds: readonly string[],
  approvedActivityIds: ReadonlySet<string>,
): boolean {
  if (mandatoryActivityIds.length === 0) return false;
  return mandatoryActivityIds.every((id) => approvedActivityIds.has(id));
}

/**
 * Determines whether all mandatory published assessments for a topic have been passed.
 */
export function areMandatoryAssessmentsPassed(
  mandatoryAssessmentIds: readonly string[],
  passedAssessmentIds: ReadonlySet<string>,
): boolean {
  if (mandatoryAssessmentIds.length === 0) return false;
  return mandatoryAssessmentIds.every((id) => passedAssessmentIds.has(id));
}
