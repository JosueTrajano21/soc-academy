import type {
  TopicDifficulty,
  TopicStatus,
  TopicViewModel,
} from "@/features/roadmaps/domain/types";
import type { ContentStatus } from "@/features/study/domain/types";

export type ActivitySubmissionStatus =
  "submitted" | "under_review" | "approved" | "revision_requested";

export type QuestionType = "multiple_choice" | "true_false";
export type AssessmentAttemptStatus = "in_progress" | "submitted";

export interface ActivityEvidenceFile {
  path: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface ActivityRecord {
  id: string;
  user_id: string;
  topic_id: string;
  slug: string;
  title: string;
  description: string;
  learning_objectives: string[];
  scenario: string;
  prerequisites_notes: string[];
  tools_required: string[];
  environment_notes: string;
  procedure_steps: string[];
  challenge_prompt: string;
  evaluation_criteria: string[];
  submission_instructions: string;
  required_evidences: string[];
  estimated_minutes: number | null;
  difficulty: TopicDifficulty;
  is_mandatory: boolean;
  allow_resubmission: boolean;
  sort_order: number;
  status: ContentStatus;
  published_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActivitySubmissionRecord {
  id: string;
  user_id: string;
  activity_id: string;
  topic_id: string;
  submission_number: number;
  response_markdown: string;
  evidence_files: ActivityEvidenceFile[];
  checklist_confirmations: string[];
  status: ActivitySubmissionStatus;
  evaluator_feedback: string;
  submitted_at: string;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AssessmentRecord {
  id: string;
  user_id: string;
  topic_id: string;
  slug: string;
  title: string;
  description: string;
  instructions: string;
  passing_score_percent: number;
  estimated_minutes: number | null;
  is_mandatory: boolean;
  status: ContentStatus;
  published_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Server-only internal question record including pedagogical explanation.
 * Never pass directly to active-attempt client props.
 */
export interface ServerQuestionRecord {
  id: string;
  user_id: string;
  assessment_id: string;
  question_type: QuestionType;
  prompt: string;
  explanation: string;
  difficulty: TopicDifficulty;
  points: number;
  sort_order: number;
  archived_at: string | null;
}

/**
 * Server-only internal option record including answer-key flag (`is_correct`).
 * Never serialize to client props before an attempt is submitted.
 */
export interface ServerQuestionOptionRecord {
  id: string;
  user_id: string;
  question_id: string;
  label: string;
  option_text: string;
  is_correct: boolean;
  sort_order: number;
}

/**
 * Safe client-facing option sent during an active attempt (zero answer-key data).
 */
export interface PublicAssessmentOption {
  id: string;
  label: string;
  option_text: string;
  sort_order: number;
}

/**
 * Safe client-facing question sent during an active attempt (zero answer-key / explanation).
 */
export interface PublicAssessmentQuestion {
  id: string;
  question_type: QuestionType;
  prompt: string;
  difficulty: TopicDifficulty;
  points: number;
  sort_order: number;
  options: PublicAssessmentOption[];
}

export interface AssessmentAttemptRecord {
  id: string;
  user_id: string;
  assessment_id: string;
  topic_id: string;
  attempt_number: number;
  status: AssessmentAttemptStatus;
  passing_score_percent: number;
  total_questions: number;
  correct_count: number;
  earned_points: number;
  max_points: number;
  score_percent: number;
  passed: boolean;
  started_at: string;
  submitted_at: string | null;
  duration_seconds: number | null;
  feedback_summary: string;
  created_at: string;
  updated_at: string;
}

export interface GradedOptionView {
  id: string;
  label: string;
  option_text: string;
  is_correct: boolean;
}

export interface GradedQuestionReview {
  questionId: string;
  questionType: QuestionType;
  prompt: string;
  difficulty: TopicDifficulty;
  points: number;
  explanation: string;
  selectedOptionId: string | null;
  correctOptionId: string | null;
  isCorrect: boolean;
  pointsAwarded: number;
  options: GradedOptionView[];
}

export interface SubmittedAttemptReview {
  attempt: AssessmentAttemptRecord;
  questions: GradedQuestionReview[];
}

export interface TopicActivitySummaryItem {
  id: string;
  slug: string;
  title: string;
  difficulty: TopicDifficulty;
  estimatedMinutes: number | null;
  isMandatory: boolean;
  submissionsCount: number;
  latestStatus: ActivitySubmissionStatus | null;
  approved: boolean;
}

export interface TopicAssessmentSummaryItem {
  id: string;
  slug: string;
  title: string;
  passingScorePercent: number;
  estimatedMinutes: number | null;
  questionsCount: number;
  isMandatory: boolean;
  attemptsCount: number;
  hasInProgressAttempt: boolean;
  bestScorePercent: number | null;
  latestScorePercent: number | null;
  passed: boolean;
}

export interface TopicPracticeAndAssessmentSummary {
  topicId: string;
  activities: TopicActivitySummaryItem[];
  assessments: TopicAssessmentSummaryItem[];
}

export interface HubAssessmentItem {
  assessment: AssessmentRecord;
  topicId: string;
  topicCode: string;
  topicSlug: string;
  topicTitle: string;
  moduleCode: string;
  moduleTitle: string;
  topicStatus: TopicStatus;
  pendingPrerequisiteCodes: string[];
  questionsCount: number;
  maxPoints: number;
  attemptsCount: number;
  inProgressAttemptId: string | null;
  inProgressAnsweredCount: number;
  bestScorePercent: number | null;
  latestAttempt: AssessmentAttemptRecord | null;
  passed: boolean;
}

export interface HubActivityItem {
  activity: ActivityRecord;
  topicId: string;
  topicCode: string;
  topicSlug: string;
  topicTitle: string;
  moduleCode: string;
  moduleTitle: string;
  topicStatus: TopicStatus;
  pendingPrerequisiteCodes: string[];
  submissionsCount: number;
  latestSubmission: ActivitySubmissionRecord | null;
  approved: boolean;
}

export interface HubHistoryEntry {
  id: string;
  kind: "assessment_attempt" | "activity_submission";
  title: string;
  href: string;
  topicCode: string;
  moduleCode: string;
  timestamp: string;
  statusLabel: string;
  statusVariant: "success" | "warning" | "danger" | "accent" | "muted";
  detail: string;
}

export interface AssessmentsHubViewModel {
  roadmapId: string;
  roadmapSlug: string;
  roadmapTitle: string;
  stages: Array<{ code: string; title: string }>;
  kpis: {
    publishedAssessments: number;
    passedAssessments: number;
    publishedActivities: number;
    approvedActivities: number;
    inProgressAttempts: number;
    totalSubmittedAttempts: number;
    passRatePercent: number | null;
    awaitingAssessmentTopics: number;
  };
  assessments: HubAssessmentItem[];
  activities: HubActivityItem[];
  recentHistory: HubHistoryEntry[];
  topicProgressOverview: Array<{
    topicId: string;
    topicCode: string;
    topicSlug: string;
    topicTitle: string;
    moduleCode: string;
    status: TopicStatus;
    requireTheory: boolean;
    theoryCompleted: boolean;
    requireActivity: boolean;
    activityCompleted: boolean;
    requireAssessment: boolean;
    assessmentPassed: boolean;
    publishedActivitiesCount: number;
    publishedAssessmentsCount: number;
  }>;
}

export interface AssessmentRunnerViewModel {
  roadmapId: string;
  roadmapSlug: string;
  roadmapTitle: string;
  topicVm: TopicViewModel;
  assessment: AssessmentRecord;
  questionsCount: number;
  maxPoints: number;
  activeAttempt: {
    attempt: AssessmentAttemptRecord;
    questions: PublicAssessmentQuestion[];
    savedAnswers: Record<string, string>;
  } | null;
  submittedReviews: SubmittedAttemptReview[];
  bestScorePercent: number | null;
  hasPassed: boolean;
}

export interface ActivityLabViewModel {
  roadmapId: string;
  roadmapSlug: string;
  roadmapTitle: string;
  topicVm: TopicViewModel;
  activity: ActivityRecord;
  submissions: ActivitySubmissionRecord[];
  hasApprovedSubmission: boolean;
  canSubmitNew: boolean;
}

export const SUBMISSION_STATUS_META: Record<
  ActivitySubmissionStatus,
  { label: string; variant: "accent" | "warning" | "success" | "danger" | "muted" }
> = {
  submitted: { label: "Enviada para avaliação", variant: "accent" },
  under_review: { label: "Em revisão", variant: "warning" },
  approved: { label: "Aprovada", variant: "success" },
  revision_requested: { label: "Revisão solicitada", variant: "warning" },
};

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: "Múltipla Escolha",
  true_false: "Verdadeiro ou Falso",
};
