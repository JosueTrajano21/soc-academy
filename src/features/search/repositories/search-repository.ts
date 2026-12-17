import { SIDEBAR_NAV_ITEMS } from "@/components/layout/navigation-config";
import type { RoadmapStatus, TopicStatus } from "@/features/roadmaps/domain/types";
import {
  isContentPublished,
  parseStringArrayJson,
} from "@/features/study/domain/markdown";
import { isLessonPublished } from "@/features/study/domain/lessons";
import type {
  ContentStatus,
  ResourceCategory,
  ResourceMaterialType,
} from "@/features/study/domain/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { executeGlobalSearch } from "@/features/search/domain/search-engine";
import type {
  GlobalSearchCategory,
  GlobalSearchCorpus,
  GlobalSearchResponse,
  SearchCorpusActivity,
  SearchCorpusAssessment,
  SearchCorpusContent,
  SearchCorpusLesson,
  SearchCorpusResource,
  SearchCorpusStage,
  SearchCorpusTopic,
  SearchCorpusTrack,
} from "@/features/search/domain/types";

export async function searchUserWorkspace(
  userId: string,
  query: string,
  category: GlobalSearchCategory = "all",
): Promise<GlobalSearchResponse> {
  const supabase = await createSupabaseServerClient();

  const [
    roadmapsRes,
    modulesRes,
    topicsRes,
    contentsRes,
    lessonsRes,
    assessmentsRes,
    activitiesRes,
    resourcesRes,
    linksRes,
    progressRes,
  ] = await Promise.all([
    supabase
      .from("roadmaps")
      .select("id, slug, title, description, status, is_primary, sort_order")
      .eq("user_id", userId)
      .is("archived_at", null)
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true }),
    supabase
      .from("modules")
      .select("id, roadmap_id, code, title, description, practical_focus, sort_order")
      .eq("user_id", userId)
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("topics")
      .select(
        "id, roadmap_id, module_id, code, slug, title, description, objective, estimated_minutes, sort_order",
      )
      .eq("user_id", userId)
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("topic_contents")
      .select(
        "id, topic_id, status, version, summary, body_markdown, learning_objectives, key_takeaways, estimated_read_minutes, published_at, archived_at",
      )
      .eq("user_id", userId)
      .eq("status", "published")
      .is("archived_at", null),
    supabase
      .from("topic_lessons")
      .select(
        "id, topic_id, slug, title, summary, objective, body_markdown, key_takeaways, estimated_minutes, sort_order, status, published_at, archived_at",
      )
      .eq("user_id", userId)
      .eq("status", "published")
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("assessments")
      .select("id, topic_id, slug, title, description, passing_score_percent")
      .eq("user_id", userId)
      .eq("status", "published")
      .is("archived_at", null),
    supabase
      .from("activities")
      .select("id, topic_id, slug, title, description")
      .eq("user_id", userId)
      .eq("status", "published")
      .is("archived_at", null),
    supabase
      .from("resources")
      .select(
        "id, title, description, url, institution, source_label, category, material_type, is_official",
      )
      .eq("user_id", userId)
      .is("archived_at", null)
      .order("is_official", { ascending: false })
      .order("title", { ascending: true }),
    supabase
      .from("topic_resources")
      .select("topic_id, resource_id")
      .eq("user_id", userId),
    supabase.from("topic_progress").select("topic_id, status").eq("user_id", userId),
  ]);

  const roadmaps = roadmapsRes.data ?? [];
  const modules = modulesRes.data ?? [];
  const topics = topicsRes.data ?? [];
  const rawContents = contentsRes.data ?? [];
  const rawLessons = lessonsRes.data ?? [];
  const rawAssessments = assessmentsRes.data ?? [];
  const rawActivities = activitiesRes.data ?? [];
  const resources = resourcesRes.data ?? [];
  const links = linksRes.data ?? [];
  const progressRows = progressRes.data ?? [];

  const roadmapById = new Map(roadmaps.map((r) => [r.id, r]));
  const moduleById = new Map(modules.map((m) => [m.id, m]));
  const progressByTopicId = new Map(
    progressRows.map((p) => [p.topic_id, p.status as TopicStatus]),
  );

  const publishedContentByTopicId = new Map<string, (typeof rawContents)[number]>();
  for (const row of rawContents) {
    if (
      isContentPublished({
        status: row.status as ContentStatus,
        published_at: row.published_at,
        archived_at: row.archived_at,
        body_markdown: row.body_markdown,
      })
    ) {
      publishedContentByTopicId.set(row.topic_id, row);
    }
  }

  const moduleSortIndex = new Map(
    modules.map((m, idx) => [m.id, idx * 1000 + m.sort_order]),
  );

  const sortedTopics = [...topics]
    .filter((t) => roadmapById.has(t.roadmap_id) && moduleById.has(t.module_id))
    .sort((a, b) => {
      const modA = moduleSortIndex.get(a.module_id) ?? 0;
      const modB = moduleSortIndex.get(b.module_id) ?? 0;
      if (modA !== modB) return modA - modB;
      return a.sort_order - b.sort_order;
    });

  const topicById = new Map(sortedTopics.map((t) => [t.id, t]));

  const corpusTopics: SearchCorpusTopic[] = sortedTopics.map((t) => {
    const roadmap = roadmapById.get(t.roadmap_id)!;
    const mod = moduleById.get(t.module_id)!;
    return {
      id: t.id,
      roadmapSlug: roadmap.slug,
      moduleCode: mod.code,
      moduleTitle: mod.title,
      code: t.code,
      slug: t.slug,
      title: t.title,
      description: t.description,
      objective: t.objective,
      status: progressByTopicId.get(t.id) ?? "locked",
      isPublished: publishedContentByTopicId.has(t.id),
      estimatedMinutes: t.estimated_minutes,
    };
  });

  const corpusContents: SearchCorpusContent[] = [];
  for (const topic of sortedTopics) {
    const content = publishedContentByTopicId.get(topic.id);
    if (!content) continue;
    const roadmap = roadmapById.get(topic.roadmap_id)!;
    const mod = moduleById.get(topic.module_id)!;
    corpusContents.push({
      id: content.id,
      topicId: topic.id,
      topicCode: topic.code,
      topicSlug: topic.slug,
      topicTitle: topic.title,
      moduleCode: mod.code,
      moduleTitle: mod.title,
      roadmapSlug: roadmap.slug,
      version: content.version,
      summary: content.summary,
      bodyMarkdown: content.body_markdown,
      learningObjectives: parseStringArrayJson(content.learning_objectives),
      keyTakeaways: parseStringArrayJson(content.key_takeaways),
      estimatedReadMinutes: content.estimated_read_minutes,
    });
  }

  const topicCodesByResourceId = new Map<string, string[]>();
  for (const link of links) {
    const topic = topicById.get(link.topic_id);
    if (!topic) continue;
    const codes = topicCodesByResourceId.get(link.resource_id) ?? [];
    if (!codes.includes(topic.code)) {
      codes.push(topic.code);
    }
    topicCodesByResourceId.set(link.resource_id, codes);
  }

  const corpusResources: SearchCorpusResource[] = resources.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    url: r.url,
    institution: r.institution,
    sourceLabel: r.source_label,
    category: r.category as ResourceCategory,
    materialType: r.material_type as ResourceMaterialType,
    isOfficial: r.is_official,
    linkedTopicCodes: topicCodesByResourceId.get(r.id) ?? [],
  }));

  const topicsCountByModuleId = new Map<string, number>();
  const publishedCountByModuleId = new Map<string, number>();
  for (const t of sortedTopics) {
    topicsCountByModuleId.set(
      t.module_id,
      (topicsCountByModuleId.get(t.module_id) ?? 0) + 1,
    );
    if (publishedContentByTopicId.has(t.id)) {
      publishedCountByModuleId.set(
        t.module_id,
        (publishedCountByModuleId.get(t.module_id) ?? 0) + 1,
      );
    }
  }

  const corpusStages: SearchCorpusStage[] = modules
    .filter((m) => roadmapById.has(m.roadmap_id))
    .map((m) => ({
      id: m.id,
      roadmapSlug: roadmapById.get(m.roadmap_id)!.slug,
      code: m.code,
      title: m.title,
      description: m.description,
      practicalFocus: m.practical_focus,
      topicsCount: topicsCountByModuleId.get(m.id) ?? 0,
      publishedTopicsCount: publishedCountByModuleId.get(m.id) ?? 0,
    }));

  const modulesCountByRoadmapId = new Map<string, number>();
  for (const m of modules) {
    modulesCountByRoadmapId.set(
      m.roadmap_id,
      (modulesCountByRoadmapId.get(m.roadmap_id) ?? 0) + 1,
    );
  }

  const topicsCountByRoadmapId = new Map<string, number>();
  for (const t of sortedTopics) {
    topicsCountByRoadmapId.set(
      t.roadmap_id,
      (topicsCountByRoadmapId.get(t.roadmap_id) ?? 0) + 1,
    );
  }

  const corpusTracks: SearchCorpusTrack[] = roadmaps.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    description: r.description,
    status: r.status as RoadmapStatus,
    isPrimary: r.is_primary,
    modulesCount: modulesCountByRoadmapId.get(r.id) ?? 0,
    topicsCount: topicsCountByRoadmapId.get(r.id) ?? 0,
  }));

  const corpusLessons: SearchCorpusLesson[] = [];
  for (const row of rawLessons) {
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
    const topic = topicById.get(row.topic_id);
    if (!topic) continue;
    const roadmap = roadmapById.get(topic.roadmap_id);
    const mod = moduleById.get(topic.module_id);
    if (!roadmap || !mod) continue;

    corpusLessons.push({
      id: row.id,
      topicId: topic.id,
      topicCode: topic.code,
      topicSlug: topic.slug,
      topicTitle: topic.title,
      moduleCode: mod.code,
      moduleTitle: mod.title,
      roadmapSlug: roadmap.slug,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      objective: row.objective,
      bodyMarkdown: row.body_markdown,
      keyTakeaways: parseStringArrayJson(row.key_takeaways),
      estimatedMinutes: row.estimated_minutes,
      sortOrder: row.sort_order,
    });
  }

  const corpusAssessments: SearchCorpusAssessment[] = [];
  for (const row of rawAssessments) {
    const topic = topicById.get(row.topic_id);
    if (!topic) continue;
    const roadmap = roadmapById.get(topic.roadmap_id);
    const mod = moduleById.get(topic.module_id);
    if (!roadmap || !mod) continue;
    corpusAssessments.push({
      id: row.id,
      topicCode: topic.code,
      moduleCode: mod.code,
      roadmapSlug: roadmap.slug,
      slug: row.slug,
      title: row.title,
      description: row.description,
      passingScorePercent: row.passing_score_percent,
    });
  }

  const corpusActivities: SearchCorpusActivity[] = [];
  for (const row of rawActivities) {
    const topic = topicById.get(row.topic_id);
    if (!topic) continue;
    const roadmap = roadmapById.get(topic.roadmap_id);
    const mod = moduleById.get(topic.module_id);
    if (!roadmap || !mod) continue;
    corpusActivities.push({
      id: row.id,
      topicCode: topic.code,
      moduleCode: mod.code,
      roadmapSlug: roadmap.slug,
      slug: row.slug,
      title: row.title,
      description: row.description,
    });
  }

  const corpus: GlobalSearchCorpus = {
    tracks: corpusTracks,
    stages: corpusStages,
    topics: corpusTopics,
    contents: corpusContents,
    lessons: corpusLessons,
    assessments: corpusAssessments,
    activities: corpusActivities,
    resources: corpusResources,
    navigation: SIDEBAR_NAV_ITEMS.map((item) => ({
      id: item.id,
      label: item.label,
      description: item.description,
      href: item.href,
      availability: item.availability,
      targetPhase: item.targetPhase,
    })),
  };

  return executeGlobalSearch(corpus, query, category);
}
