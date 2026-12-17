import type {
  TopicDifficulty,
  TopicReference,
  TopicViewModel,
} from "@/features/roadmaps/domain/types";
import type { TopicPracticeAndAssessmentSummary } from "@/features/assessments/domain/types";

export type ContentStatus = "draft" | "published" | "archived";

export type ResourceCategory =
  | "official_docs"
  | "security_tools"
  | "technical_guides"
  | "frameworks"
  | "courses_platforms"
  | "reference_articles"
  | "labs_practice";

export type ResourceMaterialType =
  | "documentation"
  | "guide"
  | "framework"
  | "tool"
  | "course"
  | "article"
  | "lab"
  | "video"
  | "book"
  | "repository";

export type ResourceLanguage = "pt-BR" | "en" | "es";

export type TopicResourceRole =
  "primary_reference" | "official_doc" | "complementary" | "practice_lab";

export interface TopicContentRecord {
  id: string;
  user_id: string;
  topic_id: string;
  status: ContentStatus;
  version: number;
  summary: string;
  body_markdown: string;
  learning_objectives: string[];
  key_takeaways: string[];
  estimated_read_minutes: number | null;
  editorial_notes: string;
  published_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TopicContentSummary {
  id: string;
  topic_id: string;
  status: ContentStatus;
  version: number;
  summary: string;
  estimated_read_minutes: number | null;
  published_at: string | null;
  isPublished: boolean;
}

export interface ResourceRecord {
  id: string;
  user_id: string;
  title: string;
  description: string;
  url: string;
  institution: string;
  source_label: string;
  category: ResourceCategory;
  material_type: ResourceMaterialType;
  level: TopicDifficulty;
  language: ResourceLanguage;
  is_official: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TopicResourceLinkRecord {
  id: string;
  user_id: string;
  topic_id: string;
  resource_id: string;
  relation_role: TopicResourceRole;
  sort_order: number;
  created_at: string;
}

export interface LinkedResourceView {
  linkId: string;
  relationRole: TopicResourceRole;
  sortOrder: number;
  resource: ResourceRecord;
}

export interface LinkedTopicSummary {
  linkId: string;
  topicId: string;
  code: string;
  slug: string;
  title: string;
  moduleCode: string;
  relationRole: TopicResourceRole;
}

export interface LibraryResourceView {
  resource: ResourceRecord;
  linkedTopics: LinkedTopicSummary[];
}

export interface LibraryTopicOption {
  id: string;
  code: string;
  slug: string;
  title: string;
  moduleCode: string;
  moduleTitle: string;
}

export interface LibraryCatalogViewModel {
  activeResources: LibraryResourceView[];
  archivedResources: ResourceRecord[];
  topics: LibraryTopicOption[];
  countsByCategory: Record<ResourceCategory, number>;
}

export interface HeadingTocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface TopicLessonRecord {
  id: string;
  user_id: string;
  topic_id: string;
  slug: string;
  title: string;
  summary: string;
  objective: string;
  body_markdown: string;
  key_takeaways: string[];
  estimated_minutes: number | null;
  sort_order: number;
  status: ContentStatus;
  published_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TopicLessonSummary {
  id: string;
  topic_id: string;
  slug: string;
  title: string;
  summary: string;
  objective: string;
  estimated_minutes: number | null;
  sort_order: number;
  completed: boolean;
  completed_at: string | null;
}

export interface TopicLessonProgressSummary {
  totalLessons: number;
  completedLessons: number;
  pendingLessons: number;
  progressPercent: number;
  totalEstimatedMinutes: number;
  allLessonsCompleted: boolean;
  nextPendingLessonSlug: string | null;
  firstLessonSlug: string | null;
}

export interface TopicStudyViewModel {
  roadmapId: string;
  roadmapSlug: string;
  roadmapTitle: string;
  topicVm: TopicViewModel;
  content: TopicContentRecord | null;
  isPublished: boolean;
  toc: HeadingTocItem[];
  lessons: TopicLessonSummary[];
  lessonProgress: TopicLessonProgressSummary;
  practiceAndAssessments?: TopicPracticeAndAssessmentSummary;
  linkedResources: LinkedResourceView[];
  previousTopic: TopicReference | null;
  nextTopic: TopicReference | null;
  pilotTopicSlug: string | null;
  pilotTopicCode?: string | null;
}

export interface LessonReaderViewModel {
  roadmapId: string;
  roadmapSlug: string;
  roadmapTitle: string;
  topicVm: TopicViewModel;
  lesson: TopicLessonRecord;
  lessonCompleted: boolean;
  lessonCompletedAt: string | null;
  lessons: TopicLessonSummary[];
  lessonProgress: TopicLessonProgressSummary;
  previousLesson: TopicLessonSummary | null;
  nextLesson: TopicLessonSummary | null;
  toc: HeadingTocItem[];
  linkedResources: LinkedResourceView[];
}

export const RESOURCE_CATEGORY_META: Record<
  ResourceCategory,
  { label: string; shortLabel: string; description: string }
> = {
  official_docs: {
    label: "Documentação Oficial",
    shortLabel: "Doc. Oficial",
    description:
      "Manuais, especificações e documentações mantidas pelos fabricantes e projetos.",
  },
  security_tools: {
    label: "Ferramentas de Segurança",
    shortLabel: "Ferramentas",
    description:
      "Utilitários defensivos, telemetria, SIEM/XDR e formatos abertos de detecção.",
  },
  technical_guides: {
    label: "Guias Técnicos",
    shortLabel: "Guias",
    description: "Playbooks operacionais, manuais práticos e guias de investigação.",
  },
  frameworks: {
    label: "Frameworks e Metodologias",
    shortLabel: "Frameworks",
    description: "Matrizes, taxonomias e padrões defensivos (MITRE ATT&CK, NIST NICE).",
  },
  courses_platforms: {
    label: "Cursos e Plataformas de Treinamento",
    shortLabel: "Cursos",
    description: "Trilhas estruturadas gratuitas e certificações oficiais de apoio.",
  },
  reference_articles: {
    label: "Artigos e Materiais de Referência",
    shortLabel: "Referências",
    description: "Referências técnicas consolidadas sobre riscos, ataques e defesa.",
  },
  labs_practice: {
    label: "Laboratórios e Ambientes de Prática",
    shortLabel: "Laboratórios",
    description:
      "Simuladores de fila SOC, desafios com artefatos reais e ambientes Blue Team.",
  },
};

export const MATERIAL_TYPE_LABELS: Record<ResourceMaterialType, string> = {
  documentation: "Documentação",
  guide: "Guia Técnico",
  framework: "Framework",
  tool: "Ferramenta",
  course: "Curso",
  article: "Artigo / Referência",
  lab: "Laboratório",
  video: "Vídeo",
  book: "Livro",
  repository: "Repositório / Padrão",
};

export const RELATION_ROLE_LABELS: Record<TopicResourceRole, string> = {
  primary_reference: "Referência Principal",
  official_doc: "Documentação Oficial",
  complementary: "Material Complementar",
  practice_lab: "Prática / Laboratório",
};
