import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  parseManualUnlockAudit,
  recalculateAllTopicStatuses,
} from "@/features/roadmaps/domain/progress";
import type {
  TopicDependencyRecord,
  TopicDifficulty,
  TopicProgressRecord,
  TopicRecord,
  TopicStatus,
} from "@/features/roadmaps/domain/types";

export type TypedSupabaseClient = SupabaseClient<Database>;

/**
 * Authoritative server-side recalculation of all active topic statuses within a roadmap.
 * Ensures unlocks cascade cleanly when prerequisites or completion criteria change,
 * and initializes missing `topic_progress` rows.
 */
export async function syncRoadmapProgressStatuses(
  supabase: TypedSupabaseClient,
  userId: string,
  roadmapId: string,
): Promise<Map<string, TopicStatus>> {
  const [modulesRes, topicsRes, depsRes] = await Promise.all([
    supabase
      .from("modules")
      .select("id, sort_order, archived_at")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId)
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("topics")
      .select("*")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId)
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("topic_dependencies")
      .select("*")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId),
  ]);

  if (modulesRes.error || topicsRes.error || depsRes.error) {
    throw new Error("Falha ao sincronizar estados do roadmap.");
  }

  const activeModuleIds = new Set((modulesRes.data ?? []).map((m) => m.id));
  const moduleOrderMap = new Map(
    (modulesRes.data ?? []).map((m, idx) => [m.id, idx * 1000 + m.sort_order]),
  );

  const activeTopics: TopicRecord[] = (topicsRes.data ?? [])
    .filter((t) => activeModuleIds.has(t.module_id))
    .map((row) => ({
      ...row,
      difficulty: row.difficulty as TopicDifficulty,
    }));

  if (activeTopics.length === 0) {
    return new Map();
  }

  const activeTopicIds = activeTopics.map((t) => t.id);
  const activeTopicIdSet = new Set(activeTopicIds);

  const activeDeps: TopicDependencyRecord[] = (depsRes.data ?? []).filter(
    (d) =>
      activeTopicIdSet.has(d.topic_id) && activeTopicIdSet.has(d.prerequisite_topic_id),
  );

  const progressRes = await supabase
    .from("topic_progress")
    .select("*")
    .eq("user_id", userId)
    .in("topic_id", activeTopicIds);

  if (progressRes.error) {
    throw new Error("Falha ao carregar progresso dos tópicos para recálculo.");
  }

  const existingProgressByTopic = new Map<string, TopicProgressRecord>();
  for (const row of progressRes.data ?? []) {
    existingProgressByTopic.set(row.topic_id, {
      ...row,
      status: row.status as TopicStatus,
      manual_unlock_audit: parseManualUnlockAudit(row.manual_unlock_audit),
    });
  }

  const recalc = recalculateAllTopicStatuses(
    activeTopics,
    activeDeps,
    existingProgressByTopic,
    moduleOrderMap,
  );

  const nowIso = new Date().toISOString();

  for (const topic of activeTopics) {
    const computedStatus = recalc.statusesByTopicId.get(topic.id) ?? "locked";
    const existing = existingProgressByTopic.get(topic.id);

    if (!existing) {
      const { error: insertErr } = await supabase.from("topic_progress").insert({
        user_id: userId,
        topic_id: topic.id,
        status: computedStatus,
        completed_at: computedStatus === "completed" ? nowIso : null,
      });
      if (insertErr) {
        throw new Error("Falha ao inicializar registro de progresso do tópico.");
      }
      continue;
    }

    const nextCompletedAt =
      computedStatus === "completed" ? (existing.completed_at ?? nowIso) : null;

    if (
      existing.status !== computedStatus ||
      existing.completed_at !== nextCompletedAt
    ) {
      const { error: updateErr } = await supabase
        .from("topic_progress")
        .update({
          status: computedStatus,
          completed_at: nextCompletedAt,
        })
        .eq("id", existing.id)
        .eq("user_id", userId);

      if (updateErr) {
        throw new Error("Falha ao atualizar estado calculado do tópico.");
      }
    }
  }

  return recalc.statusesByTopicId;
}
