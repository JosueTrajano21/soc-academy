import type { RoadmapStatus, TopicStatus } from "@/features/roadmaps/domain/types";
import type {
  ResourceCategory,
  ResourceMaterialType,
} from "@/features/study/domain/types";

export type GlobalSearchCategory =
  "all" | "topic" | "content" | "resource" | "course_track" | "navigation";

export type GlobalSearchItemKind =
  | "topic"
  | "content"
  | "lesson"
  | "assessment"
  | "activity"
  | "resource"
  | "stage"
  | "track"
  | "navigation";

export interface GlobalSearchResultItem {
  id: string;
  kind: GlobalSearchItemKind;
  category: Exclude<GlobalSearchCategory, "all">;
  groupLabel: string;
  title: string;
  subtitle: string;
  snippet?: string;
  href: string;
  external: boolean;
  code?: string;
  badge?: string;
  badgeVariant?: "accent" | "success" | "warning" | "muted" | "default";
  meta?: string;
  score: number;
}

export interface GlobalSearchResponse {
  query: string;
  category: GlobalSearchCategory;
  total: number;
  counts: Record<GlobalSearchCategory, number>;
  results: GlobalSearchResultItem[];
}

export interface SearchCorpusTrack {
  id: string;
  slug: string;
  title: string;
  description: string;
  status: RoadmapStatus;
  isPrimary: boolean;
  modulesCount: number;
  topicsCount: number;
}

export interface SearchCorpusStage {
  id: string;
  roadmapSlug: string;
  code: string;
  title: string;
  description: string;
  practicalFocus: string;
  topicsCount: number;
  publishedTopicsCount: number;
}

export interface SearchCorpusTopic {
  id: string;
  roadmapSlug: string;
  moduleCode: string;
  moduleTitle: string;
  code: string;
  slug: string;
  title: string;
  description: string;
  objective: string;
  status: TopicStatus;
  isPublished: boolean;
  estimatedMinutes: number | null;
}

export interface SearchCorpusContent {
  id: string;
  topicId: string;
  topicCode: string;
  topicSlug: string;
  topicTitle: string;
  moduleCode: string;
  moduleTitle: string;
  roadmapSlug: string;
  version: number;
  summary: string;
  bodyMarkdown: string;
  learningObjectives: string[];
  keyTakeaways: string[];
  estimatedReadMinutes: number | null;
}

export interface SearchCorpusLesson {
  id: string;
  topicId: string;
  topicCode: string;
  topicSlug: string;
  topicTitle: string;
  moduleCode: string;
  moduleTitle: string;
  roadmapSlug: string;
  slug: string;
  title: string;
  summary: string;
  objective: string;
  bodyMarkdown: string;
  keyTakeaways: string[];
  estimatedMinutes: number | null;
  sortOrder: number;
}

export interface SearchCorpusAssessment {
  id: string;
  topicCode: string;
  moduleCode: string;
  roadmapSlug: string;
  slug: string;
  title: string;
  description: string;
  passingScorePercent: number;
}

export interface SearchCorpusActivity {
  id: string;
  topicCode: string;
  moduleCode: string;
  roadmapSlug: string;
  slug: string;
  title: string;
  description: string;
}

export interface SearchCorpusResource {
  id: string;
  title: string;
  description: string;
  url: string;
  institution: string;
  sourceLabel: string;
  category: ResourceCategory;
  materialType: ResourceMaterialType;
  isOfficial: boolean;
  linkedTopicCodes: string[];
}

export interface SearchCorpusNavigation {
  id: string;
  label: string;
  description: string;
  href: string;
  availability: "active" | "upcoming";
  targetPhase?: string;
}

export interface GlobalSearchCorpus {
  tracks: SearchCorpusTrack[];
  stages: SearchCorpusStage[];
  topics: SearchCorpusTopic[];
  contents: SearchCorpusContent[];
  lessons?: SearchCorpusLesson[];
  assessments?: SearchCorpusAssessment[];
  activities?: SearchCorpusActivity[];
  resources: SearchCorpusResource[];
  navigation: SearchCorpusNavigation[];
}
