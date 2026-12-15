export type RoadmapStatus = "active" | "planned" | "archived";

export type TopicDifficulty = "beginner" | "intermediate" | "advanced";

export type TopicStatus =
  "locked" | "available" | "in_progress" | "awaiting_assessment" | "completed";

export type ModuleComputedStatus = "completed" | "in_progress" | "available" | "locked";

export interface ManualUnlockAuditEntry {
  unlockedBy: string;
  unlockedAt: string;
  reason: string;
}

export interface RoadmapRecord {
  id: string;
  user_id: string;
  slug: string;
  title: string;
  description: string;
  status: RoadmapStatus;
  is_primary: boolean;
  sort_order: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModuleRecord {
  id: string;
  user_id: string;
  roadmap_id: string;
  code: string;
  title: string;
  description: string;
  practical_focus: string;
  sort_order: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TopicRecord {
  id: string;
  user_id: string;
  roadmap_id: string;
  module_id: string;
  code: string;
  slug: string;
  title: string;
  description: string;
  objective: string;
  difficulty: TopicDifficulty;
  estimated_minutes: number;
  require_theory: boolean;
  require_activity: boolean;
  require_assessment: boolean;
  sort_order: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TopicDependencyRecord {
  id: string;
  user_id: string;
  roadmap_id: string;
  topic_id: string;
  prerequisite_topic_id: string;
  created_at: string;
}

export interface TopicProgressRecord {
  id: string;
  user_id: string;
  topic_id: string;
  status: TopicStatus;
  theory_completed: boolean;
  theory_completed_at: string | null;
  activity_completed: boolean;
  activity_completed_at: string | null;
  assessment_passed: boolean;
  assessment_passed_at: string | null;
  manual_unlock: boolean;
  manual_unlock_reason: string | null;
  manual_unlocked_by: string | null;
  manual_unlocked_at: string | null;
  manual_unlock_audit: ManualUnlockAuditEntry[];
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TopicReference {
  id: string;
  code: string;
  slug: string;
  title: string;
  moduleCode: string;
  status: TopicStatus;
}

export interface TopicPrerequisiteRef extends TopicReference {
  dependencyId: string;
  met: boolean;
}

export interface TopicCompletionCriteria {
  requireTheory: boolean;
  theoryCompleted: boolean;
  requireActivity: boolean;
  activityCompleted: boolean;
  requireAssessment: boolean;
  assessmentPassed: boolean;
}

export interface TopicViewModel {
  topic: TopicRecord;
  moduleCode: string;
  moduleTitle: string;
  progress: TopicProgressRecord;
  status: TopicStatus;
  prerequisites: TopicPrerequisiteRef[];
  pendingPrerequisites: TopicPrerequisiteRef[];
  dependents: TopicReference[];
  criteria: TopicCompletionCriteria;
  isCompleteByCriteria: boolean;
  canStart: boolean;
  canCompleteTheory: boolean;
  canManualUnlock: boolean;
}

export interface ModuleViewModel {
  module: ModuleRecord;
  topics: TopicViewModel[];
  archivedTopics: TopicRecord[];
  totalActiveTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  awaitingAssessmentTopics: number;
  availableTopics: number;
  lockedTopics: number;
  progressPercent: number;
  status: ModuleComputedStatus;
}

export interface RoadmapSummary {
  totalModules: number;
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  awaitingAssessmentTopics: number;
  availableTopics: number;
  lockedTopics: number;
  progressPercent: number;
  currentInProgressTopic: TopicViewModel | null;
  nextRecommendedTopics: TopicViewModel[];
}

export interface RoadmapViewModel {
  roadmap: RoadmapRecord;
  modules: ModuleViewModel[];
  archivedModules: ModuleRecord[];
  archivedTopics: TopicRecord[];
  dependencies: TopicDependencyRecord[];
  topologicalOrder: string[];
  hasCycle: boolean;
  summary: RoadmapSummary;
  topicsById: Record<string, TopicViewModel>;
}

export interface RoadmapListItem {
  roadmap: RoadmapRecord;
  activeModulesCount: number;
  activeTopicsCount: number;
  completedTopicsCount: number;
  progressPercent: number;
}
