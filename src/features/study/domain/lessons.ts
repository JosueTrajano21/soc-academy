import type {
  TopicLessonProgressSummary,
  TopicLessonRecord,
  TopicLessonSummary,
} from "./types";

const MIN_PUBLISHED_LESSON_BODY_LENGTH = 60;

/**
 * Determines whether a modular lesson record is published and eligible for study.
 */
export function isLessonPublished(
  lesson:
    | Pick<
        TopicLessonRecord,
        "status" | "published_at" | "archived_at" | "body_markdown"
      >
    | null
    | undefined,
): boolean {
  if (!lesson) return false;
  return (
    lesson.status === "published" &&
    lesson.published_at !== null &&
    lesson.archived_at === null &&
    lesson.body_markdown.trim().length >= MIN_PUBLISHED_LESSON_BODY_LENGTH
  );
}

/**
 * Strictly validates Markdown image sources so only local static images under `/images/`
 * or verified `https://` URLs can render. Blocks `javascript:`, `data:`, traversal (`..`),
 * protocol-relative URLs (`//`), and insecure `http://`.
 */
export function sanitizeMarkdownImageSrc(src: string | undefined): string | null {
  if (!src) return null;
  const trimmed = src.trim();
  if (!trimmed || trimmed.length > 2048) return null;

  if (
    trimmed.startsWith("/images/") &&
    !trimmed.startsWith("//") &&
    !trimmed.includes("..") &&
    !trimmed.includes("\\")
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Computes exact granular lesson progress for a topic, never exaggerating completion
 * when complementary lessons remain pending.
 */
export function computeTopicLessonProgress(
  lessons: readonly Pick<
    TopicLessonSummary,
    "slug" | "estimated_minutes" | "sort_order" | "completed"
  >[],
): TopicLessonProgressSummary {
  const ordered = [...lessons].sort((a, b) => a.sort_order - b.sort_order);
  const totalLessons = ordered.length;
  const completedLessons = ordered.filter((lesson) => lesson.completed).length;
  const pendingLessons = Math.max(0, totalLessons - completedLessons);
  const progressPercent =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const totalEstimatedMinutes = ordered.reduce(
    (acc, lesson) => acc + (lesson.estimated_minutes ?? 0),
    0,
  );
  const nextPending = ordered.find((lesson) => !lesson.completed) ?? null;

  return {
    totalLessons,
    completedLessons,
    pendingLessons,
    progressPercent,
    totalEstimatedMinutes,
    allLessonsCompleted: totalLessons > 0 && completedLessons === totalLessons,
    nextPendingLessonSlug: nextPending?.slug ?? null,
    firstLessonSlug: ordered[0]?.slug ?? null,
  };
}

/**
 * Returns an honest, human-readable label distinguishing curricular completion
 * from granular lesson progress.
 */
export function describeLessonCompletionState(
  lessonProgress: TopicLessonProgressSummary,
  theoryCompleted: boolean,
): {
  label: string;
  hasPendingComplementaryLessons: boolean;
} {
  if (lessonProgress.totalLessons === 0) {
    return {
      label: theoryCompleted ? "Estudo teórico concluído" : "Sem lições publicadas",
      hasPendingComplementaryLessons: false,
    };
  }

  if (theoryCompleted && !lessonProgress.allLessonsCompleted) {
    return {
      label: `Concluído no Roadmap · ${lessonProgress.completedLessons}/${lessonProgress.totalLessons} lições (${lessonProgress.pendingLessons} complementar${lessonProgress.pendingLessons > 1 ? "es" : ""} pendente${lessonProgress.pendingLessons > 1 ? "s" : ""})`,
      hasPendingComplementaryLessons: true,
    };
  }

  if (lessonProgress.allLessonsCompleted) {
    return {
      label: `${lessonProgress.completedLessons}/${lessonProgress.totalLessons} lições concluídas (100%)`,
      hasPendingComplementaryLessons: false,
    };
  }

  return {
    label: `${lessonProgress.completedLessons} de ${lessonProgress.totalLessons} lições concluídas (${lessonProgress.progressPercent}%)`,
    hasPendingComplementaryLessons: false,
  };
}
