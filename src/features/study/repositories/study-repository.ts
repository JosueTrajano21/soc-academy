import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database.types";
import { getRoadmapViewModel } from "@/features/roadmaps/repositories/roadmap-repository";
import type { TopicDifficulty, TopicReference } from "@/features/roadmaps/domain/types";
import {
  extractTableOfContents,
  isContentPublished,
  parseStringArrayJson,
} from "@/features/study/domain/markdown";
import {
  computeTopicLessonProgress,
  isLessonPublished,
} from "@/features/study/domain/lessons";
import { getTopicPracticeAndAssessmentByTopicId } from "@/features/assessments/repositories/assessments-repository";
import type {
  ContentStatus,
  LessonReaderViewModel,
  LibraryCatalogViewModel,
  LibraryResourceView,
  LibraryTopicOption,
  LinkedResourceView,
  LinkedTopicSummary,
  ResourceCategory,
  ResourceLanguage,
  ResourceMaterialType,
  ResourceRecord,
  TopicContentRecord,
  TopicContentSummary,
  TopicLessonProgressSummary,
  TopicLessonRecord,
  TopicLessonSummary,
  TopicResourceRole,
  TopicStudyViewModel,
} from "@/features/study/domain/types";

function toTopicContentRecord(row: Tables<"topic_contents">): TopicContentRecord {
  return {
    ...row,
    status: row.status as ContentStatus,
    learning_objectives: parseStringArrayJson(row.learning_objectives),
    key_takeaways: parseStringArrayJson(row.key_takeaways),
  };
}

function toResourceRecord(row: Tables<"resources">): ResourceRecord {
  return {
    ...row,
    category: row.category as ResourceCategory,
    material_type: row.material_type as ResourceMaterialType,
    level: row.level as TopicDifficulty,
    language: row.language as ResourceLanguage,
  };
}

function toTopicLessonRecord(row: Tables<"topic_lessons">): TopicLessonRecord {
  return {
    ...row,
    status: row.status as ContentStatus,
    key_takeaways: parseStringArrayJson(row.key_takeaways),
  };
}

export async function getLessonProgressSummaryByTopicId(
  userId: string,
): Promise<Record<string, TopicLessonProgressSummary>> {
  const supabase = await createSupabaseServerClient();
  const [lessonsRes, progressRes] = await Promise.all([
    supabase
      .from("topic_lessons")
      .select(
        "id, topic_id, slug, estimated_minutes, sort_order, status, published_at, archived_at, body_markdown",
      )
      .eq("user_id", userId)
      .eq("status", "published")
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("lesson_progress")
      .select("lesson_id, topic_id, completed, completed_at")
      .eq("user_id", userId)
      .eq("completed", true),
  ]);

  if (lessonsRes.error || !lessonsRes.data) {
    return {};
  }

  const completedIds = new Set((progressRes.data ?? []).map((row) => row.lesson_id));
  const lessonsByTopic = new Map<
    string,
    {
      slug: string;
      estimated_minutes: number | null;
      sort_order: number;
      completed: boolean;
    }[]
  >();

  for (const row of lessonsRes.data) {
    if (
      !isLessonPublished({
        status: row.status as ContentStatus,
        published_at: row.published_at,
        archived_at: row.archived_at,
        body_markdown: row.body_markdown,
      })
    ) {
      continue;
    }

    const list = lessonsByTopic.get(row.topic_id) ?? [];
    list.push({
      slug: row.slug,
      estimated_minutes: row.estimated_minutes,
      sort_order: row.sort_order,
      completed: completedIds.has(row.id),
    });
    lessonsByTopic.set(row.topic_id, list);
  }

  const result: Record<string, TopicLessonProgressSummary> = {};
  for (const [topicId, list] of lessonsByTopic.entries()) {
    result[topicId] = computeTopicLessonProgress(list);
  }
  return result;
}

export async function getActiveContentSummaryByTopicId(
  userId: string,
): Promise<Record<string, TopicContentSummary>> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("topic_contents")
    .select(
      "id, topic_id, status, version, summary, body_markdown, estimated_read_minutes, published_at, archived_at",
    )
    .eq("user_id", userId)
    .is("archived_at", null);

  if (error || !data) {
    return {};
  }

  const map: Record<string, TopicContentSummary> = {};
  for (const row of data) {
    const status = row.status as ContentStatus;
    map[row.topic_id] = {
      id: row.id,
      topic_id: row.topic_id,
      status,
      version: row.version,
      summary: row.summary,
      estimated_read_minutes: row.estimated_read_minutes,
      published_at: row.published_at,
      isPublished: isContentPublished({
        status,
        published_at: row.published_at,
        archived_at: row.archived_at,
        body_markdown: row.body_markdown,
      }),
    };
  }
  return map;
}

export async function getPublishedContentsCount(userId: string): Promise<number> {
  const summaryMap = await getActiveContentSummaryByTopicId(userId);
  return Object.values(summaryMap).filter((item) => item.isPublished).length;
}

export async function getTopicStudyViewModel(
  userId: string,
  topicSlug: string,
  roadmapSlug?: string,
): Promise<TopicStudyViewModel | null> {
  const supabase = await createSupabaseServerClient();

  // Resolve target topic by slug to determine its roadmap when roadmapSlug is omitted
  let targetRoadmapId: string | undefined;
  if (!roadmapSlug) {
    const { data: matchedTopic } = await supabase
      .from("topics")
      .select("roadmap_id")
      .eq("user_id", userId)
      .eq("slug", topicSlug)
      .is("archived_at", null)
      .limit(1);

    targetRoadmapId = matchedTopic?.[0]?.roadmap_id;
  }

  const roadmapVm = await getRoadmapViewModel(userId, {
    roadmapId: targetRoadmapId,
    slug: roadmapSlug,
  });

  if (!roadmapVm) {
    return null;
  }

  const topicVm = Object.values(roadmapVm.topicsById).find(
    (item) => item.topic.slug === topicSlug || item.topic.id === topicSlug,
  );

  if (!topicVm) {
    return null;
  }

  const [
    contentRes,
    linksRes,
    publishedSummaryMap,
    lessonsRes,
    lessonProgressRes,
    practiceMap,
  ] = await Promise.all([
    supabase
      .from("topic_contents")
      .select("*")
      .eq("user_id", userId)
      .eq("topic_id", topicVm.topic.id)
      .is("archived_at", null)
      .limit(1),
    supabase
      .from("topic_resources")
      .select("id, relation_role, sort_order, resource_id")
      .eq("user_id", userId)
      .eq("topic_id", topicVm.topic.id)
      .order("sort_order", { ascending: true }),
    getActiveContentSummaryByTopicId(userId),
    supabase
      .from("topic_lessons")
      .select("*")
      .eq("user_id", userId)
      .eq("topic_id", topicVm.topic.id)
      .eq("status", "published")
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("lesson_progress")
      .select("lesson_id, completed, completed_at")
      .eq("user_id", userId)
      .eq("topic_id", topicVm.topic.id),
    getTopicPracticeAndAssessmentByTopicId(userId),
  ]);

  const progressByLessonId = new Map(
    (lessonProgressRes.data ?? []).map((row) => [row.lesson_id, row]),
  );

  const lessons: TopicLessonSummary[] = (lessonsRes.data ?? [])
    .map(toTopicLessonRecord)
    .filter((lesson) => isLessonPublished(lesson))
    .map((lesson) => {
      const lp = progressByLessonId.get(lesson.id);
      return {
        id: lesson.id,
        topic_id: lesson.topic_id,
        slug: lesson.slug,
        title: lesson.title,
        summary: lesson.summary,
        objective: lesson.objective,
        estimated_minutes: lesson.estimated_minutes,
        sort_order: lesson.sort_order,
        completed: Boolean(lp?.completed),
        completed_at: lp?.completed ? (lp.completed_at ?? null) : null,
      };
    });

  const lessonProgress = computeTopicLessonProgress(lessons);

  const content = contentRes.data?.[0]
    ? toTopicContentRecord(contentRes.data[0])
    : null;
  const published = isContentPublished(content) || lessons.length > 0;
  const toc = content && published ? extractTableOfContents(content.body_markdown) : [];

  const resourceIds = (linksRes.data ?? []).map((l) => l.resource_id);
  let linkedResources: LinkedResourceView[] = [];

  if (resourceIds.length > 0) {
    const resourcesRes = await supabase
      .from("resources")
      .select("*")
      .eq("user_id", userId)
      .in("id", resourceIds)
      .is("archived_at", null);

    const resById = new Map(
      (resourcesRes.data ?? []).map((row) => [row.id, toResourceRecord(row)]),
    );

    linkedResources = (linksRes.data ?? [])
      .map((link) => {
        const resource = resById.get(link.resource_id);
        if (!resource) return null;
        return {
          linkId: link.id,
          relationRole: link.relation_role as TopicResourceRole,
          sortOrder: link.sort_order,
          resource,
        };
      })
      .filter((item): item is LinkedResourceView => item !== null);
  }

  // Previous / Next navigation along topological curriculum order
  const orderedIds = roadmapVm.topologicalOrder;
  const currentIdx = orderedIds.indexOf(topicVm.topic.id);

  const toRef = (id: string | undefined): TopicReference | null => {
    if (!id) return null;
    const target = roadmapVm.topicsById[id];
    if (!target) return null;
    return {
      id: target.topic.id,
      code: target.topic.code,
      slug: target.topic.slug,
      title: target.topic.title,
      moduleCode: target.moduleCode,
      status: target.status,
    };
  };

  const previousTopic = currentIdx > 0 ? toRef(orderedIds[currentIdx - 1]) : null;
  const nextTopic =
    currentIdx >= 0 && currentIdx < orderedIds.length - 1
      ? toRef(orderedIds[currentIdx + 1])
      : null;

  // Identify first published topic (pilot) for clean cross-linking from upcoming pages
  let pilotTopicSlug: string | null = null;
  let pilotTopicCode: string | null = null;
  for (const id of orderedIds) {
    if (publishedSummaryMap[id]?.isPublished) {
      pilotTopicSlug = roadmapVm.topicsById[id]?.topic.slug ?? null;
      pilotTopicCode = roadmapVm.topicsById[id]?.topic.code ?? null;
      break;
    }
  }

  return {
    roadmapId: roadmapVm.roadmap.id,
    roadmapSlug: roadmapVm.roadmap.slug,
    roadmapTitle: roadmapVm.roadmap.title,
    topicVm,
    content,
    isPublished: published,
    toc,
    lessons,
    lessonProgress,
    practiceAndAssessments: practiceMap[topicVm.topic.id] ?? {
      topicId: topicVm.topic.id,
      activities: [],
      assessments: [],
    },
    linkedResources,
    previousTopic,
    nextTopic,
    pilotTopicSlug,
    pilotTopicCode,
  };
}

export async function getLessonReaderViewModel(
  userId: string,
  topicSlug: string,
  lessonSlug: string,
  roadmapSlug?: string,
): Promise<LessonReaderViewModel | null> {
  const study = await getTopicStudyViewModel(userId, topicSlug, roadmapSlug);
  if (!study || study.lessons.length === 0) {
    return null;
  }

  const matchedIndex = study.lessons.findIndex(
    (item) => item.slug === lessonSlug || item.id === lessonSlug,
  );
  if (matchedIndex === -1) {
    return null;
  }

  const matchedSummary = study.lessons[matchedIndex]!;
  const supabase = await createSupabaseServerClient();
  const { data: lessonRow } = await supabase
    .from("topic_lessons")
    .select("*")
    .eq("id", matchedSummary.id)
    .eq("user_id", userId)
    .eq("topic_id", study.topicVm.topic.id)
    .is("archived_at", null)
    .maybeSingle();

  if (!lessonRow) {
    return null;
  }

  const lesson = toTopicLessonRecord(lessonRow);
  if (!isLessonPublished(lesson)) {
    return null;
  }

  const previousLesson = matchedIndex > 0 ? study.lessons[matchedIndex - 1]! : null;
  const nextLesson =
    matchedIndex < study.lessons.length - 1 ? study.lessons[matchedIndex + 1]! : null;

  return {
    roadmapId: study.roadmapId,
    roadmapSlug: study.roadmapSlug,
    roadmapTitle: study.roadmapTitle,
    topicVm: study.topicVm,
    lesson,
    lessonCompleted: matchedSummary.completed,
    lessonCompletedAt: matchedSummary.completed_at,
    lessons: study.lessons,
    lessonProgress: study.lessonProgress,
    previousLesson,
    nextLesson,
    toc: extractTableOfContents(lesson.body_markdown),
    linkedResources: study.linkedResources,
  };
}

export async function getLibraryCatalog(
  userId: string,
): Promise<LibraryCatalogViewModel> {
  const supabase = await createSupabaseServerClient();

  const [resourcesRes, linksRes, topicsRes, modulesRes] = await Promise.all([
    supabase
      .from("resources")
      .select("*")
      .eq("user_id", userId)
      .order("is_official", { ascending: false })
      .order("title", { ascending: true }),
    supabase
      .from("topic_resources")
      .select("id, topic_id, resource_id, relation_role, sort_order")
      .eq("user_id", userId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("topics")
      .select("id, module_id, code, slug, title, sort_order, archived_at")
      .eq("user_id", userId)
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("modules")
      .select("id, code, title, sort_order, archived_at")
      .eq("user_id", userId)
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
  ]);

  const moduleById = new Map((modulesRes.data ?? []).map((m) => [m.id, m]));
  const moduleSortIndex = new Map(
    (modulesRes.data ?? []).map((m, idx) => [m.id, idx * 1000 + m.sort_order]),
  );

  const topics: LibraryTopicOption[] = (topicsRes.data ?? [])
    .filter((t) => moduleById.has(t.module_id))
    .sort((a, b) => {
      const modA = moduleSortIndex.get(a.module_id) ?? 0;
      const modB = moduleSortIndex.get(b.module_id) ?? 0;
      if (modA !== modB) return modA - modB;
      return a.sort_order - b.sort_order;
    })
    .map((t) => {
      const mod = moduleById.get(t.module_id)!;
      return {
        id: t.id,
        code: t.code,
        slug: t.slug,
        title: t.title,
        moduleCode: mod.code,
        moduleTitle: mod.title,
      };
    });

  const topicById = new Map(topics.map((t) => [t.id, t]));

  const linksByResourceId = new Map<string, LinkedTopicSummary[]>();
  for (const link of linksRes.data ?? []) {
    const topic = topicById.get(link.topic_id);
    if (!topic) continue;
    const list = linksByResourceId.get(link.resource_id) ?? [];
    list.push({
      linkId: link.id,
      topicId: topic.id,
      code: topic.code,
      slug: topic.slug,
      title: topic.title,
      moduleCode: topic.moduleCode,
      relationRole: link.relation_role as TopicResourceRole,
    });
    linksByResourceId.set(link.resource_id, list);
  }

  const allResources = (resourcesRes.data ?? []).map(toResourceRecord);
  const activeRecords = allResources.filter((r) => r.archived_at === null);
  const archivedResources = allResources.filter((r) => r.archived_at !== null);

  const countsByCategory: Record<ResourceCategory, number> = {
    official_docs: 0,
    security_tools: 0,
    technical_guides: 0,
    frameworks: 0,
    courses_platforms: 0,
    reference_articles: 0,
    labs_practice: 0,
  };

  const activeResources: LibraryResourceView[] = activeRecords.map((resource) => {
    countsByCategory[resource.category] += 1;
    return {
      resource,
      linkedTopics: linksByResourceId.get(resource.id) ?? [],
    };
  });

  return {
    activeResources,
    archivedResources,
    topics,
    countsByCategory,
  };
}
