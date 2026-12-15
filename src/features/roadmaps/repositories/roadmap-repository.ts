import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database.types";
import {
  buildRoadmapViewModel,
  calculateProgressPercent,
  parseManualUnlockAudit,
} from "@/features/roadmaps/domain/progress";
import type {
  ModuleRecord,
  RoadmapListItem,
  RoadmapRecord,
  RoadmapStatus,
  RoadmapViewModel,
  TopicDependencyRecord,
  TopicDifficulty,
  TopicProgressRecord,
  TopicRecord,
  TopicStatus,
} from "@/features/roadmaps/domain/types";

function toRoadmapRecord(row: Tables<"roadmaps">): RoadmapRecord {
  return {
    ...row,
    status: row.status as RoadmapStatus,
  };
}

function toModuleRecord(row: Tables<"modules">): ModuleRecord {
  return { ...row };
}

function toTopicRecord(row: Tables<"topics">): TopicRecord {
  return {
    ...row,
    difficulty: row.difficulty as TopicDifficulty,
  };
}

function toDependencyRecord(row: Tables<"topic_dependencies">): TopicDependencyRecord {
  return { ...row };
}

function toProgressRecord(row: Tables<"topic_progress">): TopicProgressRecord {
  return {
    ...row,
    status: row.status as TopicStatus,
    manual_unlock_audit: parseManualUnlockAudit(row.manual_unlock_audit),
  };
}

export async function listUserRoadmaps(userId: string): Promise<RoadmapListItem[]> {
  const supabase = await createSupabaseServerClient();

  const [roadmapsRes, modulesRes, topicsRes, progressRes] = await Promise.all([
    supabase
      .from("roadmaps")
      .select("*")
      .eq("user_id", userId)
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true }),
    supabase
      .from("modules")
      .select("id, roadmap_id, archived_at")
      .eq("user_id", userId)
      .is("archived_at", null),
    supabase
      .from("topics")
      .select("id, roadmap_id, module_id, archived_at")
      .eq("user_id", userId)
      .is("archived_at", null),
    supabase
      .from("topic_progress")
      .select("topic_id, status")
      .eq("user_id", userId)
      .eq("status", "completed"),
  ]);

  if (roadmapsRes.error || !roadmapsRes.data) {
    return [];
  }

  const activeModuleIds = new Set((modulesRes.data ?? []).map((m) => m.id));
  const completedTopicIds = new Set((progressRes.data ?? []).map((p) => p.topic_id));

  return roadmapsRes.data.map((row) => {
    const roadmap = toRoadmapRecord(row);
    const activeModulesCount = (modulesRes.data ?? []).filter(
      (m) => m.roadmap_id === roadmap.id,
    ).length;
    const roadmapActiveTopics = (topicsRes.data ?? []).filter(
      (t) => t.roadmap_id === roadmap.id && activeModuleIds.has(t.module_id),
    );
    const activeTopicsCount = roadmapActiveTopics.length;
    const completedTopicsCount = roadmapActiveTopics.filter((t) =>
      completedTopicIds.has(t.id),
    ).length;

    return {
      roadmap,
      activeModulesCount,
      activeTopicsCount,
      completedTopicsCount,
      progressPercent: calculateProgressPercent(
        completedTopicsCount,
        activeTopicsCount,
      ),
    };
  });
}

export async function getRoadmapViewModel(
  userId: string,
  options?: { roadmapId?: string; slug?: string },
): Promise<RoadmapViewModel | null> {
  const supabase = await createSupabaseServerClient();

  let roadmapQuery = supabase.from("roadmaps").select("*").eq("user_id", userId);

  if (options?.roadmapId) {
    roadmapQuery = roadmapQuery.eq("id", options.roadmapId);
  } else if (options?.slug) {
    roadmapQuery = roadmapQuery.eq("slug", options.slug);
  } else {
    roadmapQuery = roadmapQuery
      .is("archived_at", null)
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true })
      .limit(1);
  }

  const { data: roadmapRows, error: roadmapError } = await roadmapQuery;

  if (roadmapError || !roadmapRows || roadmapRows.length === 0) {
    return null;
  }

  const roadmap = toRoadmapRecord(roadmapRows[0]!);

  const [modulesRes, topicsRes, depsRes] = await Promise.all([
    supabase
      .from("modules")
      .select("*")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmap.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("topics")
      .select("*")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmap.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("topic_dependencies")
      .select("*")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmap.id),
  ]);

  if (modulesRes.error || topicsRes.error || depsRes.error) {
    throw new Error("Não foi possível carregar os dados estruturais do roadmap.");
  }

  const topicIds = (topicsRes.data ?? []).map((t) => t.id);
  let progressRows: Tables<"topic_progress">[] = [];

  if (topicIds.length > 0) {
    const progressRes = await supabase
      .from("topic_progress")
      .select("*")
      .eq("user_id", userId)
      .in("topic_id", topicIds);

    if (progressRes.error) {
      throw new Error("Não foi possível carregar o progresso dos tópicos.");
    }
    progressRows = progressRes.data ?? [];
  }

  return buildRoadmapViewModel({
    roadmap,
    modules: (modulesRes.data ?? []).map(toModuleRecord),
    topics: (topicsRes.data ?? []).map(toTopicRecord),
    dependencies: (depsRes.data ?? []).map(toDependencyRecord),
    progressRecords: progressRows.map(toProgressRecord),
  });
}

export async function getPrimaryRoadmapViewModel(
  userId: string,
): Promise<RoadmapViewModel | null> {
  return getRoadmapViewModel(userId);
}
