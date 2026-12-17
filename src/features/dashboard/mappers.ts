import type { DashboardKpiData } from "@/features/dashboard/components/kpi-metrics-row";
import type { NextStepRecommendation } from "@/features/dashboard/components/next-steps-card";
import type { RoadmapPreviewItem } from "@/features/dashboard/components/roadmap-preview-card";
import type { RoadmapViewModel } from "@/features/roadmaps/domain/types";

export interface DashboardRoadmapSnapshot {
  kpiData: DashboardKpiData;
  roadmapTitle?: string;
  roadmapSummaryText?: string;
  previewItems: RoadmapPreviewItem[];
  totalModulesCount: number;
  overallProgressPercent: number | null;
  overallSummaryText?: string;
  nextSteps: NextStepRecommendation[];
}

const PREVIEW_LIMIT = 5;

/**
 * Projects a live RoadmapViewModel into the Dashboard cards using a single
 * consistent source of truth, while strictly keeping Courses, Achievements,
 * and Study Hours as null (empty states) until their respective phases exist.
 */
export function buildDashboardRoadmapSnapshot(
  viewModel: RoadmapViewModel | null,
  publishedTopicIds?: readonly string[],
): DashboardRoadmapSnapshot {
  const publishedCount =
    publishedTopicIds !== undefined ? publishedTopicIds.length : null;
  const publishedSet = new Set(publishedTopicIds ?? []);

  if (!viewModel || viewModel.summary.totalTopics === 0) {
    return {
      kpiData: {
        roadmapProgressPercent: null,
        availableCoursesCount:
          publishedCount !== null && publishedCount > 0 ? publishedCount : null,
        unlockedAchievementsCount: null,
        totalStudyHours: null,
      },
      previewItems: [],
      totalModulesCount: viewModel?.summary.totalModules ?? 0,
      overallProgressPercent: null,
      nextSteps: [],
    };
  }

  const { summary, modules, roadmap } = viewModel;

  // Choose up to 5 modules anchored around the first non-completed module so the
  // preview always highlights current progress and immediate upcoming milestones.
  const firstPendingIdx = modules.findIndex((m) => m.status !== "completed");
  const windowStart =
    firstPendingIdx === -1
      ? Math.max(0, modules.length - PREVIEW_LIMIT)
      : Math.max(0, Math.min(firstPendingIdx - 1, modules.length - PREVIEW_LIMIT));

  const visibleModules = modules.slice(windowStart, windowStart + PREVIEW_LIMIT);

  const previewItems: RoadmapPreviewItem[] = visibleModules.map((modVm) => ({
    id: modVm.module.id,
    code: modVm.module.code,
    title: modVm.module.title,
    status: modVm.status,
    progressPercent: modVm.progressPercent,
    completedTopics: modVm.completedTopics,
    totalTopics: modVm.totalActiveTopics,
  }));

  const nextSteps: NextStepRecommendation[] = summary.nextRecommendedTopics.map(
    (topicVm) => {
      const actionPrefix =
        topicVm.status === "in_progress"
          ? "Continuar"
          : topicVm.status === "awaiting_assessment"
            ? "Avaliação pendente:"
            : "Estudar";

      const hasContent = publishedSet.has(topicVm.topic.id);

      return {
        id: topicVm.topic.id,
        label: `${actionPrefix} ${topicVm.topic.code} — ${topicVm.topic.title}`,
        href:
          topicVm.status === "awaiting_assessment"
            ? "/avaliacoes"
            : hasContent
              ? `/estudos/${encodeURIComponent(topicVm.topic.slug)}?roadmap=${encodeURIComponent(roadmap.slug)}`
              : `/roadmap?slug=${encodeURIComponent(roadmap.slug)}&topic=${encodeURIComponent(topicVm.topic.slug)}`,
      };
    },
  );

  const inProgressLabel = summary.currentInProgressTopic
    ? `Em andamento: ${summary.currentInProgressTopic.topic.code}`
    : `${summary.availableTopics} tópico(s) disponível(is)`;

  return {
    kpiData: {
      roadmapProgressPercent: summary.progressPercent,
      roadmapSubtitle: `${summary.completedTopics} de ${summary.totalTopics} tópicos`,
      availableCoursesCount:
        publishedCount !== null && publishedCount > 0 ? publishedCount : null,
      unlockedAchievementsCount: null,
      totalStudyHours: null,
    },
    roadmapTitle: roadmap.title,
    roadmapSummaryText: `${summary.totalModules} etapas ativas · ${summary.totalTopics} tópicos · ${inProgressLabel}`,
    previewItems,
    totalModulesCount: summary.totalModules,
    overallProgressPercent: summary.progressPercent,
    overallSummaryText: `${summary.completedTopics} de ${summary.totalTopics} tópicos concluídos em ${summary.totalModules} etapas ativas.`,
    nextSteps,
  };
}
