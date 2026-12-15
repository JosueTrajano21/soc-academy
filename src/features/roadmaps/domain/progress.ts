import { buildAdjacencyMaps, topologicalSortTopics } from "./dag";
import type {
  ManualUnlockAuditEntry,
  ModuleComputedStatus,
  ModuleRecord,
  ModuleViewModel,
  RoadmapRecord,
  RoadmapViewModel,
  TopicCompletionCriteria,
  TopicDependencyRecord,
  TopicPrerequisiteRef,
  TopicProgressRecord,
  TopicRecord,
  TopicReference,
  TopicStatus,
  TopicViewModel,
} from "./types";

/**
 * Canonical progress formula across the entire SOC Academy platform:
 * Progresso = (tópicos concluídos / total de tópicos ativos) × 100
 * Rounded once with Math.round for consistent display across Roadmap, Modules, and Dashboard.
 */
export function calculateProgressPercent(
  completedTopicsCount: number,
  totalActiveTopicsCount: number,
): number {
  if (totalActiveTopicsCount <= 0 || completedTopicsCount <= 0) {
    return 0;
  }

  const clampedCompleted = Math.min(completedTopicsCount, totalActiveTopicsCount);
  return Math.round((clampedCompleted / totalActiveTopicsCount) * 100);
}

/**
 * Evaluates whether all mandatory completion criteria configured on a topic are satisfied.
 */
export function areCompletionCriteriaMet(
  topic: Pick<
    TopicRecord,
    "require_theory" | "require_activity" | "require_assessment"
  >,
  progress: Pick<
    TopicProgressRecord,
    "theory_completed" | "activity_completed" | "assessment_passed"
  >,
): boolean {
  const hasAnyCriterion =
    topic.require_theory || topic.require_activity || topic.require_assessment;
  if (!hasAnyCriterion) {
    return progress.theory_completed;
  }

  const theoryOk = !topic.require_theory || progress.theory_completed;
  const activityOk = !topic.require_activity || progress.activity_completed;
  const assessmentOk = !topic.require_assessment || progress.assessment_passed;

  return theoryOk && activityOk && assessmentOk;
}

/**
 * Builds a default non-persisted progress snapshot for a topic that does not yet have a row.
 */
export function createDefaultTopicProgress(
  userId: string,
  topicId: string,
  initialStatus: TopicStatus = "locked",
): TopicProgressRecord {
  const now = new Date(0).toISOString();
  return {
    id: `virtual-${topicId}`,
    user_id: userId,
    topic_id: topicId,
    status: initialStatus,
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
    created_at: now,
    updated_at: now,
  };
}

/**
 * Authoritative topic state machine.
 * - `locked`: at least one active prerequisite is not completed AND no audited manual unlock exists (unless topic was already completed with criteria still met).
 * - `completed`: all mandatory criteria met (and unlocked or previously completed).
 * - `awaiting_assessment`: unlocked, `require_assessment` is true, `assessment_passed` is false, and all other required criteria (theory/activity) are met.
 * - `in_progress`: unlocked and work has started (`started_at`, `theory_completed`, `activity_completed`, or `assessment_passed`), but criteria are not yet met.
 * - `available`: unlocked and ready to start.
 */
export function evaluateTopicStatus(
  topic: Pick<
    TopicRecord,
    "require_theory" | "require_activity" | "require_assessment"
  >,
  progress: Pick<
    TopicProgressRecord,
    | "status"
    | "theory_completed"
    | "activity_completed"
    | "assessment_passed"
    | "manual_unlock"
    | "started_at"
    | "completed_at"
  >,
  prerequisiteStatuses: readonly TopicStatus[],
): TopicStatus {
  const allPrereqsCompleted = prerequisiteStatuses.every(
    (status) => status === "completed",
  );
  const isUnlocked = allPrereqsCompleted || progress.manual_unlock;
  const criteriaMet = areCompletionCriteriaMet(topic, progress);

  if (criteriaMet && (isUnlocked || progress.completed_at !== null)) {
    return "completed";
  }

  if (!isUnlocked) {
    return "locked";
  }

  const theoryReady = !topic.require_theory || progress.theory_completed;
  const activityReady = !topic.require_activity || progress.activity_completed;

  if (
    topic.require_assessment &&
    !progress.assessment_passed &&
    theoryReady &&
    activityReady
  ) {
    return "awaiting_assessment";
  }

  const hasStarted =
    progress.started_at !== null ||
    progress.theory_completed ||
    progress.activity_completed ||
    progress.assessment_passed;

  if (hasStarted) {
    return "in_progress";
  }

  return "available";
}

export interface StatusRecalculationResult {
  statusesByTopicId: Map<string, TopicStatus>;
  changedTopicIds: string[];
  topologicalOrder: string[];
  hasCycle: boolean;
}

/**
 * Recalculates statuses for all active topics in topological order so prerequisite
 * completions cascade immediately to downstream dependents in a single pass.
 */
export function recalculateAllTopicStatuses(
  activeTopics: readonly TopicRecord[],
  dependencies: readonly TopicDependencyRecord[],
  progressByTopicId: ReadonlyMap<string, TopicProgressRecord>,
  moduleSortOrderById?: ReadonlyMap<string, number>,
): StatusRecalculationResult {
  const topo = topologicalSortTopics(activeTopics, dependencies, moduleSortOrderById);
  const orderedIds = [...topo.orderedIds, ...topo.remainingIds];
  const topicById = new Map(activeTopics.map((topic) => [topic.id, topic]));
  const { prereqsByTopic } = buildAdjacencyMaps(
    activeTopics.map((topic) => topic.id),
    dependencies,
  );

  const statusesByTopicId = new Map<string, TopicStatus>();
  const changedTopicIds: string[] = [];

  for (const topicId of orderedIds) {
    const topic = topicById.get(topicId);
    if (!topic) continue;

    const existingProgress =
      progressByTopicId.get(topicId) ??
      createDefaultTopicProgress(topic.user_id, topicId);

    const prereqIds = prereqsByTopic.get(topicId) ?? [];
    const prereqStatuses = prereqIds.map(
      (prereqId) => statusesByTopicId.get(prereqId) ?? "locked",
    );

    const computedStatus = evaluateTopicStatus(topic, existingProgress, prereqStatuses);
    statusesByTopicId.set(topicId, computedStatus);

    if (existingProgress.status !== computedStatus) {
      changedTopicIds.push(topicId);
    }
  }

  return {
    statusesByTopicId,
    changedTopicIds,
    topologicalOrder: topo.orderedIds,
    hasCycle: topo.hasCycle,
  };
}

/**
 * Computes the summary status of a module strictly from its active topics.
 */
export function deriveModuleStatus(
  topics: readonly Pick<TopicViewModel, "status">[],
): ModuleComputedStatus {
  if (topics.length === 0) {
    return "locked";
  }

  const allCompleted = topics.every((t) => t.status === "completed");
  if (allCompleted) {
    return "completed";
  }

  const hasProgress = topics.some(
    (t) =>
      t.status === "completed" ||
      t.status === "in_progress" ||
      t.status === "awaiting_assessment",
  );
  if (hasProgress) {
    return "in_progress";
  }

  const hasAvailable = topics.some((t) => t.status === "available");
  if (hasAvailable) {
    return "available";
  }

  return "locked";
}

/**
 * Selects the next recommended study topics in curriculum/topological order:
 * 1. Topics already `in_progress`
 * 2. Topics `awaiting_assessment`
 * 3. Topics `available` (all prerequisites satisfied or explicitly unlocked)
 */
export function getNextRecommendedTopics(
  topicsById: Readonly<Record<string, TopicViewModel>>,
  topologicalOrder: readonly string[],
  limit = 3,
): TopicViewModel[] {
  const ordered = topologicalOrder
    .map((id) => topicsById[id])
    .filter((item): item is TopicViewModel => Boolean(item));

  const inProgress = ordered.filter((item) => item.status === "in_progress");
  const awaitingAssessment = ordered.filter(
    (item) => item.status === "awaiting_assessment",
  );
  const available = ordered.filter((item) => item.status === "available");

  return [...inProgress, ...awaitingAssessment, ...available].slice(0, limit);
}

/**
 * Normalizes JSONB manual unlock audit payloads from PostgreSQL safely.
 */
export function parseManualUnlockAudit(raw: unknown): ManualUnlockAuditEntry[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const result: ManualUnlockAuditEntry[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      "unlockedBy" in item &&
      "unlockedAt" in item &&
      "reason" in item &&
      typeof item.unlockedBy === "string" &&
      typeof item.unlockedAt === "string" &&
      typeof item.reason === "string"
    ) {
      result.push({
        unlockedBy: item.unlockedBy,
        unlockedAt: item.unlockedAt,
        reason: item.reason,
      });
    }
  }
  return result;
}

export interface BuildRoadmapViewModelInput {
  roadmap: RoadmapRecord;
  modules: readonly ModuleRecord[];
  topics: readonly TopicRecord[];
  dependencies: readonly TopicDependencyRecord[];
  progressRecords: readonly TopicProgressRecord[];
}

/**
 * Single source of truth constructing the complete RoadmapViewModel shared by
 * Guided View, Graph View (React Flow), Management Panel, and Dashboard.
 */
export function buildRoadmapViewModel({
  roadmap,
  modules,
  topics,
  dependencies,
  progressRecords,
}: BuildRoadmapViewModelInput): RoadmapViewModel {
  const sortedModules = [...modules].sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.code.localeCompare(b.code, "pt-BR", { numeric: true });
  });

  const activeModules = sortedModules.filter((m) => m.archived_at === null);
  const archivedModules = sortedModules.filter((m) => m.archived_at !== null);
  const activeModuleById = new Map(activeModules.map((m) => [m.id, m]));
  const moduleSortOrderById = new Map(
    activeModules.map((m, idx) => [m.id, idx * 1000 + m.sort_order]),
  );

  const sortedTopics = [...topics].sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.code.localeCompare(b.code, "pt-BR", { numeric: true });
  });

  // Topics are active only if both the topic and its parent module are not archived.
  const activeTopics = sortedTopics.filter(
    (t) => t.archived_at === null && activeModuleById.has(t.module_id),
  );
  const archivedTopics = sortedTopics.filter(
    (t) => t.archived_at !== null || !activeModuleById.has(t.module_id),
  );
  const activeTopicIds = new Set(activeTopics.map((t) => t.id));

  const activeDependencies = dependencies.filter(
    (edge) =>
      activeTopicIds.has(edge.topic_id) &&
      activeTopicIds.has(edge.prerequisite_topic_id),
  );

  const progressByTopicId = new Map(
    progressRecords.map((record) => [record.topic_id, record]),
  );

  const recalculation = recalculateAllTopicStatuses(
    activeTopics,
    activeDependencies,
    progressByTopicId,
    moduleSortOrderById,
  );

  const topicById = new Map(activeTopics.map((t) => [t.id, t]));
  const topicsById: Record<string, TopicViewModel> = {};

  for (const topic of activeTopics) {
    const parentModule = activeModuleById.get(topic.module_id)!;
    const rawProgress =
      progressByTopicId.get(topic.id) ??
      createDefaultTopicProgress(topic.user_id, topic.id, "locked");
    const computedStatus = recalculation.statusesByTopicId.get(topic.id) ?? "locked";
    const progress: TopicProgressRecord = {
      ...rawProgress,
      status: computedStatus,
    };

    const criteria: TopicCompletionCriteria = {
      requireTheory: topic.require_theory,
      theoryCompleted: progress.theory_completed,
      requireActivity: topic.require_activity,
      activityCompleted: progress.activity_completed,
      requireAssessment: topic.require_assessment,
      assessmentPassed: progress.assessment_passed,
    };

    const prerequisites: TopicPrerequisiteRef[] = activeDependencies
      .filter((edge) => edge.topic_id === topic.id)
      .map((edge) => {
        const prereqTopic = topicById.get(edge.prerequisite_topic_id)!;
        const prereqModule = activeModuleById.get(prereqTopic.module_id)!;
        const prereqStatus =
          recalculation.statusesByTopicId.get(prereqTopic.id) ?? "locked";
        return {
          dependencyId: edge.id,
          id: prereqTopic.id,
          code: prereqTopic.code,
          slug: prereqTopic.slug,
          title: prereqTopic.title,
          moduleCode: prereqModule.code,
          status: prereqStatus,
          met: prereqStatus === "completed",
        };
      })
      .sort((a, b) => a.code.localeCompare(b.code, "pt-BR", { numeric: true }));

    const pendingPrerequisites = prerequisites.filter((prereq) => !prereq.met);

    const dependents: TopicReference[] = activeDependencies
      .filter((edge) => edge.prerequisite_topic_id === topic.id)
      .map((edge) => {
        const depTopic = topicById.get(edge.topic_id)!;
        const depModule = activeModuleById.get(depTopic.module_id)!;
        const depStatus = recalculation.statusesByTopicId.get(depTopic.id) ?? "locked";
        return {
          id: depTopic.id,
          code: depTopic.code,
          slug: depTopic.slug,
          title: depTopic.title,
          moduleCode: depModule.code,
          status: depStatus,
        };
      })
      .sort((a, b) => a.code.localeCompare(b.code, "pt-BR", { numeric: true }));

    const isCompleteByCriteria = areCompletionCriteriaMet(topic, progress);
    const canStart = computedStatus === "available";
    const canCompleteTheory =
      computedStatus === "available" ||
      computedStatus === "in_progress" ||
      computedStatus === "awaiting_assessment" ||
      computedStatus === "completed";
    const canManualUnlock = computedStatus === "locked";

    topicsById[topic.id] = {
      topic,
      moduleCode: parentModule.code,
      moduleTitle: parentModule.title,
      progress,
      status: computedStatus,
      prerequisites,
      pendingPrerequisites,
      dependents,
      criteria,
      isCompleteByCriteria,
      canStart,
      canCompleteTheory,
      canManualUnlock,
    };
  }

  const moduleViewModels: ModuleViewModel[] = activeModules.map((mod) => {
    const modTopics = activeTopics
      .filter((t) => t.module_id === mod.id)
      .map((t) => topicsById[t.id]!);
    const modArchivedTopics = sortedTopics.filter(
      (t) => t.module_id === mod.id && t.archived_at !== null,
    );

    const completedTopics = modTopics.filter((t) => t.status === "completed").length;
    const inProgressTopics = modTopics.filter((t) => t.status === "in_progress").length;
    const awaitingAssessmentTopics = modTopics.filter(
      (t) => t.status === "awaiting_assessment",
    ).length;
    const availableTopics = modTopics.filter((t) => t.status === "available").length;
    const lockedTopics = modTopics.filter((t) => t.status === "locked").length;
    const totalActiveTopics = modTopics.length;

    return {
      module: mod,
      topics: modTopics,
      archivedTopics: modArchivedTopics,
      totalActiveTopics,
      completedTopics,
      inProgressTopics,
      awaitingAssessmentTopics,
      availableTopics,
      lockedTopics,
      progressPercent: calculateProgressPercent(completedTopics, totalActiveTopics),
      status: deriveModuleStatus(modTopics),
    };
  });

  const allTopicVms = Object.values(topicsById);
  const totalTopics = allTopicVms.length;
  const completedTopics = allTopicVms.filter((t) => t.status === "completed").length;
  const inProgressTopics = allTopicVms.filter((t) => t.status === "in_progress").length;
  const awaitingAssessmentTopics = allTopicVms.filter(
    (t) => t.status === "awaiting_assessment",
  ).length;
  const availableTopics = allTopicVms.filter((t) => t.status === "available").length;
  const lockedTopics = allTopicVms.filter((t) => t.status === "locked").length;

  const nextRecommendedTopics = getNextRecommendedTopics(
    topicsById,
    recalculation.topologicalOrder,
    3,
  );
  const currentInProgressTopic =
    nextRecommendedTopics.find((t) => t.status === "in_progress") ?? null;

  return {
    roadmap,
    modules: moduleViewModels,
    archivedModules,
    archivedTopics,
    dependencies: activeDependencies,
    topologicalOrder: recalculation.topologicalOrder,
    hasCycle: recalculation.hasCycle,
    summary: {
      totalModules: moduleViewModels.length,
      totalTopics,
      completedTopics,
      inProgressTopics,
      awaitingAssessmentTopics,
      availableTopics,
      lockedTopics,
      progressPercent: calculateProgressPercent(completedTopics, totalTopics),
      currentInProgressTopic,
      nextRecommendedTopics,
    },
    topicsById,
  };
}
