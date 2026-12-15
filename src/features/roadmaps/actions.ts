"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/types/database.types";
import {
  validateArchiveModule,
  validateArchiveTopic,
  validateEdgeAddition,
} from "@/features/roadmaps/domain/dag";
import {
  parseManualUnlockAudit,
  recalculateAllTopicStatuses,
} from "@/features/roadmaps/domain/progress";
import type {
  ManualUnlockAuditEntry,
  TopicDependencyRecord,
  TopicDifficulty,
  TopicProgressRecord,
  TopicRecord,
  TopicStatus,
} from "@/features/roadmaps/domain/types";
import {
  addDependencySchema,
  createModuleSchema,
  createRoadmapSchema,
  createTopicSchema,
  manualUnlockSchema,
  moduleActionSchema,
  removeDependencySchema,
  reorderModuleSchema,
  reorderTopicSchema,
  roadmapIdSchema,
  startTopicSchema,
  toggleTheorySchema,
  topicActionSchema,
  updateModuleSchema,
  updateRoadmapSchema,
  updateTopicSchema,
} from "@/features/roadmaps/schemas";

export interface RoadmapActionResult<T = undefined> {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
  data?: T;
}

type TypedSupabase = SupabaseClient<Database>;

function mapZodErrors(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

function revalidateRoadmapRoutes() {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/roadmap");
  revalidatePath("/trilhas");
  revalidatePath("/cursos");
  revalidatePath("/estudos", "layout");
}

async function getAuthenticatedContext(): Promise<
  | { ok: true; supabase: TypedSupabase; userId: string }
  | { ok: false; result: RoadmapActionResult<never> }
> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      result: {
        ok: false,
        message: "Sessão expirada. Faça login novamente para continuar.",
      },
    };
  }

  return { ok: true, supabase, userId: user.id };
}

/**
 * Authoritative server-side recalculation of all active topic statuses within a roadmap.
 * Ensures unlocks cascade cleanly when prerequisites or completion criteria change,
 * and initializes missing `topic_progress` rows.
 */
async function syncRoadmapProgressStatuses(
  supabase: TypedSupabase,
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

// ---------------------------------------------------------------------------
// Learning progression actions (server-authoritative)
// ---------------------------------------------------------------------------

export async function startTopicAction(input: {
  roadmapId: string;
  topicId: string;
}): Promise<RoadmapActionResult> {
  const parsed = startTopicSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dados inválidos para iniciar o tópico.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { roadmapId, topicId } = parsed.data;

  const statuses = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const currentStatus = statuses.get(topicId);

  if (!currentStatus) {
    return { ok: false, message: "Tópico ativo não encontrado neste roadmap." };
  }

  if (currentStatus === "locked") {
    return {
      ok: false,
      message:
        "Este tópico está bloqueado por pré-requisitos pendentes. Conclua os pré-requisitos ou registre uma liberação manual justificada.",
    };
  }

  if (currentStatus === "completed") {
    return { ok: true, message: "Este tópico já está concluído." };
  }

  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from("topic_progress")
    .update({
      started_at: nowIso,
    })
    .eq("user_id", userId)
    .eq("topic_id", topicId)
    .is("started_at", null);

  if (error) {
    return { ok: false, message: "Não foi possível iniciar o estudo do tópico." };
  }

  await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  revalidateRoadmapRoutes();

  return { ok: true, message: "Tópico marcado como em andamento." };
}

export async function toggleTheoryCompletionAction(input: {
  roadmapId: string;
  topicId: string;
  completed: boolean;
}): Promise<RoadmapActionResult<{ status: TopicStatus }>> {
  const parsed = toggleTheorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dados inválidos para atualizar o estudo teórico.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { roadmapId, topicId, completed } = parsed.data;

  const statuses = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const currentStatus = statuses.get(topicId);

  if (!currentStatus) {
    return { ok: false, message: "Tópico ativo não encontrado neste roadmap." };
  }

  if (currentStatus === "locked") {
    return {
      ok: false,
      message:
        "Não é possível concluir a teoria de um tópico bloqueado. Conclua os pré-requisitos primeiro.",
    };
  }

  const { data: existingRow } = await supabase
    .from("topic_progress")
    .select("started_at")
    .eq("user_id", userId)
    .eq("topic_id", topicId)
    .single();

  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from("topic_progress")
    .update({
      theory_completed: completed,
      theory_completed_at: completed ? nowIso : null,
      started_at: existingRow?.started_at ?? nowIso,
    })
    .eq("user_id", userId)
    .eq("topic_id", topicId);

  if (error) {
    return {
      ok: false,
      message: "Não foi possível atualizar o estado do estudo teórico.",
    };
  }

  const nextStatuses = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const nextStatus = nextStatuses.get(topicId) ?? currentStatus;
  revalidateRoadmapRoutes();

  if (completed && nextStatus === "completed") {
    return {
      ok: true,
      message:
        "Tópico concluído e pré-requisitos dos tópicos dependentes atualizados automaticamente.",
      data: { status: nextStatus },
    };
  }

  if (completed && nextStatus === "awaiting_assessment") {
    return {
      ok: true,
      message:
        "Estudo teórico concluído. O tópico aguarda aprovação na avaliação obrigatória (Fase 7).",
      data: { status: nextStatus },
    };
  }

  if (completed) {
    return {
      ok: true,
      message:
        "Estudo teórico registrado. O tópico ainda aguarda critérios obrigatórios adicionais para conclusão.",
      data: { status: nextStatus },
    };
  }

  return {
    ok: true,
    message: "Estudo teórico reaberto e disponibilidade dos dependentes recalculada.",
    data: { status: nextStatus },
  };
}

export async function manualUnlockTopicAction(input: {
  roadmapId: string;
  topicId: string;
  reason: string;
}): Promise<RoadmapActionResult> {
  const parsed = manualUnlockSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Informe uma justificativa válida para a liberação manual.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { roadmapId, topicId, reason } = parsed.data;

  const statuses = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const currentStatus = statuses.get(topicId);

  if (!currentStatus) {
    return { ok: false, message: "Tópico ativo não encontrado neste roadmap." };
  }

  if (currentStatus !== "locked") {
    return {
      ok: false,
      message: "A liberação manual se aplica apenas a tópicos atualmente bloqueados.",
    };
  }

  const { data: existingRow, error: fetchError } = await supabase
    .from("topic_progress")
    .select("id, manual_unlock_audit")
    .eq("user_id", userId)
    .eq("topic_id", topicId)
    .single();

  if (fetchError || !existingRow) {
    return { ok: false, message: "Registro de progresso não encontrado." };
  }

  const nowIso = new Date().toISOString();
  const previousAudit = parseManualUnlockAudit(existingRow.manual_unlock_audit);
  const nextAudit: ManualUnlockAuditEntry[] = [
    ...previousAudit,
    {
      unlockedBy: userId,
      unlockedAt: nowIso,
      reason,
    },
  ];

  const { error: updateError } = await supabase
    .from("topic_progress")
    .update({
      manual_unlock: true,
      manual_unlock_reason: reason,
      manual_unlocked_by: userId,
      manual_unlocked_at: nowIso,
      manual_unlock_audit: nextAudit as unknown as NonNullable<Json>,
    })
    .eq("id", existingRow.id)
    .eq("user_id", userId);

  if (updateError) {
    return { ok: false, message: "Não foi possível registrar a liberação manual." };
  }

  await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  revalidateRoadmapRoutes();

  return {
    ok: true,
    message: "Liberação manual registrada com trilha de auditoria.",
  };
}

// ---------------------------------------------------------------------------
// Dependency DAG actions
// ---------------------------------------------------------------------------

export async function addTopicDependencyAction(input: {
  roadmapId: string;
  topicId: string;
  prerequisiteTopicId: string;
}): Promise<RoadmapActionResult> {
  const parsed = addDependencySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Dependência inválida entre os tópicos.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { roadmapId, topicId, prerequisiteTopicId } = parsed.data;

  const [modulesRes, topicsRes, depsRes] = await Promise.all([
    supabase
      .from("modules")
      .select("id")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId)
      .is("archived_at", null),
    supabase
      .from("topics")
      .select("id, module_id")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId)
      .is("archived_at", null),
    supabase
      .from("topic_dependencies")
      .select("topic_id, prerequisite_topic_id")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId),
  ]);

  if (modulesRes.error || topicsRes.error || depsRes.error) {
    return {
      ok: false,
      message: "Não foi possível validar o grafo de dependências no servidor.",
    };
  }

  const activeModuleIds = new Set((modulesRes.data ?? []).map((m) => m.id));
  const activeTopicIds = (topicsRes.data ?? [])
    .filter((t) => activeModuleIds.has(t.module_id))
    .map((t) => t.id);

  const validation = validateEdgeAddition(activeTopicIds, depsRes.data ?? [], {
    topic_id: topicId,
    prerequisite_topic_id: prerequisiteTopicId,
  });

  if (!validation.valid) {
    return {
      ok: false,
      message: validation.message ?? "Dependência rejeitada pelo motor DAG.",
    };
  }

  const { error: insertError } = await supabase.from("topic_dependencies").insert({
    user_id: userId,
    roadmap_id: roadmapId,
    topic_id: topicId,
    prerequisite_topic_id: prerequisiteTopicId,
  });

  if (insertError) {
    return {
      ok: false,
      message:
        insertError.code === "23514"
          ? "Dependência rejeitada pela regra anti-ciclo do banco de dados."
          : insertError.code === "23505"
            ? "Essa dependência já está cadastrada."
            : "Não foi possível salvar a dependência.",
    };
  }

  await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  revalidateRoadmapRoutes();

  return {
    ok: true,
    message: "Dependência adicionada e disponibilidade do roadmap recalculada.",
  };
}

export async function removeTopicDependencyAction(input: {
  roadmapId: string;
  dependencyId: string;
}): Promise<RoadmapActionResult> {
  const parsed = removeDependencySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Identificador de dependência inválido." };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { roadmapId, dependencyId } = parsed.data;

  const { error } = await supabase
    .from("topic_dependencies")
    .delete()
    .eq("id", dependencyId)
    .eq("roadmap_id", roadmapId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: "Não foi possível remover a dependência." };
  }

  await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  revalidateRoadmapRoutes();

  return {
    ok: true,
    message: "Dependência removida e tópicos desbloqueados recalculados.",
  };
}

// ---------------------------------------------------------------------------
// Roadmaps CRUD & soft-archiving
// ---------------------------------------------------------------------------

export async function createRoadmapAction(input: {
  title: string;
  slug: string;
  description?: string;
  status?: "active" | "planned";
}): Promise<RoadmapActionResult<{ id: string; slug: string }>> {
  const parsed = createRoadmapSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os campos do roadmap antes de salvar.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { data: existing } = await supabase
    .from("roadmaps")
    .select("sort_order")
    .eq("user_id", userId)
    .order("sort_order", { ascending: false })
    .limit(1);

  const nextOrder = (existing?.[0]?.sort_order ?? 0) + 1;

  const { data, error } = await supabase
    .from("roadmaps")
    .insert({
      user_id: userId,
      title: parsed.data.title,
      slug: parsed.data.slug,
      description: parsed.data.description,
      status: parsed.data.status,
      is_primary: false,
      sort_order: nextOrder,
    })
    .select("id, slug")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message:
        error?.code === "23505"
          ? "Já existe um roadmap com este slug."
          : "Não foi possível criar o roadmap.",
    };
  }

  revalidateRoadmapRoutes();
  return {
    ok: true,
    message: "Roadmap criado com sucesso.",
    data,
  };
}

export async function updateRoadmapAction(input: {
  roadmapId: string;
  title: string;
  description?: string;
  status: "active" | "planned";
}): Promise<RoadmapActionResult> {
  const parsed = updateRoadmapSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os dados do roadmap.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;

  const { data, error } = await supabase
    .from("roadmaps")
    .update({
      title: parsed.data.title,
      description: parsed.data.description,
      status: parsed.data.status,
    })
    .eq("id", parsed.data.roadmapId)
    .eq("user_id", userId)
    .is("archived_at", null)
    .select("id");

  if (error || !data || data.length === 0) {
    return { ok: false, message: "Não foi possível atualizar o roadmap." };
  }

  revalidateRoadmapRoutes();
  return { ok: true, message: "Roadmap atualizado com sucesso." };
}

export async function setPrimaryRoadmapAction(input: {
  roadmapId: string;
}): Promise<RoadmapActionResult> {
  const parsed = roadmapIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Roadmap inválido." };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;

  const { data: target, error: targetError } = await supabase
    .from("roadmaps")
    .select("id, archived_at")
    .eq("id", parsed.data.roadmapId)
    .eq("user_id", userId)
    .single();

  if (targetError || !target || target.archived_at !== null) {
    return {
      ok: false,
      message: "Não é possível definir um roadmap arquivado como principal.",
    };
  }

  const { error: clearErr } = await supabase
    .from("roadmaps")
    .update({ is_primary: false })
    .eq("user_id", userId)
    .eq("is_primary", true);

  if (clearErr) {
    return { ok: false, message: "Falha ao atualizar o roadmap principal anterior." };
  }

  const { error: setErr } = await supabase
    .from("roadmaps")
    .update({ is_primary: true, status: "active" })
    .eq("id", parsed.data.roadmapId)
    .eq("user_id", userId);

  if (setErr) {
    return { ok: false, message: "Falha ao definir o novo roadmap principal." };
  }

  revalidateRoadmapRoutes();
  return { ok: true, message: "Roadmap principal atualizado." };
}

export async function archiveRoadmapAction(input: {
  roadmapId: string;
}): Promise<RoadmapActionResult> {
  const parsed = roadmapIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Roadmap inválido." };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { data: target } = await supabase
    .from("roadmaps")
    .select("id, is_primary")
    .eq("id", parsed.data.roadmapId)
    .eq("user_id", userId)
    .single();

  if (!target) {
    return { ok: false, message: "Roadmap não encontrado." };
  }

  if (target.is_primary) {
    return {
      ok: false,
      message:
        "Defina outro roadmap como principal antes de arquivar o roadmap principal atual.",
    };
  }

  const { error } = await supabase
    .from("roadmaps")
    .update({
      archived_at: new Date().toISOString(),
      status: "archived",
    })
    .eq("id", parsed.data.roadmapId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: "Não foi possível arquivar o roadmap." };
  }

  revalidateRoadmapRoutes();
  return { ok: true, message: "Roadmap arquivado com histórico preservado." };
}

export async function restoreRoadmapAction(input: {
  roadmapId: string;
}): Promise<RoadmapActionResult> {
  const parsed = roadmapIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Roadmap inválido." };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { error } = await supabase
    .from("roadmaps")
    .update({
      archived_at: null,
      status: "active",
    })
    .eq("id", parsed.data.roadmapId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: "Não foi possível restaurar o roadmap." };
  }

  revalidateRoadmapRoutes();
  return { ok: true, message: "Roadmap restaurado com sucesso." };
}

// ---------------------------------------------------------------------------
// Modules CRUD, ordering & soft-archiving
// ---------------------------------------------------------------------------

export async function createModuleAction(input: {
  roadmapId: string;
  code: string;
  title: string;
  description?: string;
  practicalFocus?: string;
}): Promise<RoadmapActionResult<{ id: string }>> {
  const parsed = createModuleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os dados do módulo.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { data: lastMod } = await supabase
    .from("modules")
    .select("sort_order")
    .eq("user_id", userId)
    .eq("roadmap_id", parsed.data.roadmapId)
    .order("sort_order", { ascending: false })
    .limit(1);

  const nextOrder = (lastMod?.[0]?.sort_order ?? 0) + 1;

  const { data, error } = await supabase
    .from("modules")
    .insert({
      user_id: userId,
      roadmap_id: parsed.data.roadmapId,
      code: parsed.data.code.toUpperCase(),
      title: parsed.data.title,
      description: parsed.data.description,
      practical_focus: parsed.data.practicalFocus,
      sort_order: nextOrder,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message:
        error?.code === "23505"
          ? "Já existe um módulo com este código neste roadmap."
          : "Não foi possível criar o módulo.",
    };
  }

  revalidateRoadmapRoutes();
  return { ok: true, message: "Módulo criado com sucesso.", data };
}

export async function updateModuleAction(input: {
  roadmapId: string;
  moduleId: string;
  code: string;
  title: string;
  description?: string;
  practicalFocus?: string;
}): Promise<RoadmapActionResult> {
  const parsed = updateModuleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os dados do módulo.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { data, error } = await supabase
    .from("modules")
    .update({
      code: parsed.data.code.toUpperCase(),
      title: parsed.data.title,
      description: parsed.data.description,
      practical_focus: parsed.data.practicalFocus,
    })
    .eq("id", parsed.data.moduleId)
    .eq("roadmap_id", parsed.data.roadmapId)
    .eq("user_id", userId)
    .select("id");

  if (error || !data || data.length === 0) {
    return {
      ok: false,
      message:
        error?.code === "23505"
          ? "Já existe outro módulo com este código neste roadmap."
          : "Não foi possível atualizar o módulo.",
    };
  }

  revalidateRoadmapRoutes();
  return { ok: true, message: "Módulo atualizado com sucesso." };
}

export async function reorderModuleAction(input: {
  roadmapId: string;
  moduleId: string;
  direction: "up" | "down";
}): Promise<RoadmapActionResult> {
  const parsed = reorderModuleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Dados inválidos para reordenar módulo." };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { data: modules, error } = await supabase
    .from("modules")
    .select("id, sort_order")
    .eq("user_id", userId)
    .eq("roadmap_id", parsed.data.roadmapId)
    .is("archived_at", null)
    .order("sort_order", { ascending: true });

  if (error || !modules) {
    return { ok: false, message: "Falha ao carregar módulos para reordenação." };
  }

  const index = modules.findIndex((m) => m.id === parsed.data.moduleId);
  if (index === -1) {
    return { ok: false, message: "Módulo não encontrado." };
  }

  const swapIndex = parsed.data.direction === "up" ? index - 1 : index + 1;
  if (swapIndex < 0 || swapIndex >= modules.length) {
    return { ok: true, message: "O módulo já está na extremidade da lista." };
  }

  const reordered = [...modules];
  const [moved] = reordered.splice(index, 1);
  reordered.splice(swapIndex, 0, moved!);

  for (let i = 0; i < reordered.length; i++) {
    const mod = reordered[i]!;
    if (mod.sort_order !== i + 1) {
      const { error: updErr } = await supabase
        .from("modules")
        .update({ sort_order: i + 1 })
        .eq("id", mod.id)
        .eq("user_id", userId);
      if (updErr) {
        return { ok: false, message: "Não foi possível salvar a nova ordenação." };
      }
    }
  }

  revalidateRoadmapRoutes();
  return { ok: true, message: "Ordem dos módulos atualizada." };
}

export async function archiveModuleAction(input: {
  roadmapId: string;
  moduleId: string;
}): Promise<RoadmapActionResult> {
  const parsed = moduleActionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Módulo inválido." };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { roadmapId, moduleId } = parsed.data;

  const [modulesRes, topicsRes, depsRes] = await Promise.all([
    supabase
      .from("modules")
      .select("id")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId)
      .is("archived_at", null),
    supabase
      .from("topics")
      .select("id, module_id")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId)
      .is("archived_at", null),
    supabase
      .from("topic_dependencies")
      .select("topic_id, prerequisite_topic_id")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId),
  ]);

  if (modulesRes.error || topicsRes.error || depsRes.error) {
    return { ok: false, message: "Erro ao verificar dependências do módulo." };
  }

  const activeModuleIds = new Set((modulesRes.data ?? []).map((m) => m.id));
  const activeTopics = (topicsRes.data ?? []).filter((t) =>
    activeModuleIds.has(t.module_id),
  );

  const check = validateArchiveModule(moduleId, activeTopics, depsRes.data ?? []);
  if (!check.allowed) {
    return {
      ok: false,
      message: check.message ?? "Existem tópicos dependentes deste módulo.",
    };
  }

  const { error } = await supabase
    .from("modules")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", moduleId)
    .eq("roadmap_id", roadmapId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: "Não foi possível arquivar o módulo." };
  }

  await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  revalidateRoadmapRoutes();
  return {
    ok: true,
    message: "Módulo arquivado com todo o histórico de progresso preservado.",
  };
}

export async function restoreModuleAction(input: {
  roadmapId: string;
  moduleId: string;
}): Promise<RoadmapActionResult> {
  const parsed = moduleActionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Módulo inválido." };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { error } = await supabase
    .from("modules")
    .update({ archived_at: null })
    .eq("id", parsed.data.moduleId)
    .eq("roadmap_id", parsed.data.roadmapId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: "Não foi possível restaurar o módulo." };
  }

  await syncRoadmapProgressStatuses(supabase, userId, parsed.data.roadmapId);
  revalidateRoadmapRoutes();
  return { ok: true, message: "Módulo restaurado e progresso recalculado." };
}

// ---------------------------------------------------------------------------
// Topics CRUD, ordering & soft-archiving
// ---------------------------------------------------------------------------

export async function createTopicAction(input: {
  roadmapId: string;
  moduleId: string;
  code: string;
  slug: string;
  title: string;
  description?: string;
  objective?: string;
  difficulty?: "beginner" | "intermediate" | "advanced";
  estimatedMinutes?: number;
  requireTheory?: boolean;
  requireActivity?: boolean;
  requireAssessment?: boolean;
}): Promise<RoadmapActionResult<{ id: string }>> {
  const parsed = createTopicSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os dados do tópico antes de salvar.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { data: lastTopic } = await supabase
    .from("topics")
    .select("sort_order")
    .eq("user_id", userId)
    .eq("module_id", parsed.data.moduleId)
    .order("sort_order", { ascending: false })
    .limit(1);

  const nextOrder = (lastTopic?.[0]?.sort_order ?? 0) + 1;

  const { data, error } = await supabase
    .from("topics")
    .insert({
      user_id: userId,
      roadmap_id: parsed.data.roadmapId,
      module_id: parsed.data.moduleId,
      code: parsed.data.code,
      slug: parsed.data.slug,
      title: parsed.data.title,
      description: parsed.data.description,
      objective: parsed.data.objective,
      difficulty: parsed.data.difficulty,
      estimated_minutes: parsed.data.estimatedMinutes,
      require_theory: parsed.data.requireTheory,
      require_activity: parsed.data.requireActivity,
      require_assessment: parsed.data.requireAssessment,
      sort_order: nextOrder,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message:
        error?.code === "23505"
          ? "Já existe um tópico com este código ou slug neste roadmap."
          : "Não foi possível criar o tópico.",
    };
  }

  // Initialize progress row via authoritative sync
  await syncRoadmapProgressStatuses(supabase, userId, parsed.data.roadmapId);
  revalidateRoadmapRoutes();

  return { ok: true, message: "Tópico criado com sucesso.", data };
}

export async function updateTopicAction(input: {
  roadmapId: string;
  topicId: string;
  moduleId: string;
  code: string;
  title: string;
  description?: string;
  objective?: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number;
  requireTheory: boolean;
  requireActivity: boolean;
  requireAssessment: boolean;
}): Promise<RoadmapActionResult> {
  const parsed = updateTopicSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os dados do tópico.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { data, error } = await supabase
    .from("topics")
    .update({
      module_id: parsed.data.moduleId,
      code: parsed.data.code,
      title: parsed.data.title,
      description: parsed.data.description,
      objective: parsed.data.objective,
      difficulty: parsed.data.difficulty,
      estimated_minutes: parsed.data.estimatedMinutes,
      require_theory: parsed.data.requireTheory,
      require_activity: parsed.data.requireActivity,
      require_assessment: parsed.data.requireAssessment,
    })
    .eq("id", parsed.data.topicId)
    .eq("roadmap_id", parsed.data.roadmapId)
    .eq("user_id", userId)
    .select("id");

  if (error || !data || data.length === 0) {
    return {
      ok: false,
      message:
        error?.code === "23505"
          ? "Já existe outro tópico com este código neste roadmap."
          : "Não foi possível atualizar o tópico.",
    };
  }

  await syncRoadmapProgressStatuses(supabase, userId, parsed.data.roadmapId);
  revalidateRoadmapRoutes();
  return { ok: true, message: "Tópico atualizado e critérios recalculados." };
}

export async function reorderTopicAction(input: {
  roadmapId: string;
  topicId: string;
  direction: "up" | "down";
}): Promise<RoadmapActionResult> {
  const parsed = reorderTopicSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Dados inválidos para reordenar tópico." };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { data: targetTopic } = await supabase
    .from("topics")
    .select("id, module_id")
    .eq("id", parsed.data.topicId)
    .eq("roadmap_id", parsed.data.roadmapId)
    .eq("user_id", userId)
    .is("archived_at", null)
    .single();

  if (!targetTopic) {
    return { ok: false, message: "Tópico não encontrado." };
  }

  const { data: siblings, error } = await supabase
    .from("topics")
    .select("id, sort_order")
    .eq("user_id", userId)
    .eq("module_id", targetTopic.module_id)
    .is("archived_at", null)
    .order("sort_order", { ascending: true });

  if (error || !siblings) {
    return { ok: false, message: "Falha ao carregar tópicos do módulo." };
  }

  const index = siblings.findIndex((t) => t.id === parsed.data.topicId);
  const swapIndex = parsed.data.direction === "up" ? index - 1 : index + 1;
  if (index === -1 || swapIndex < 0 || swapIndex >= siblings.length) {
    return { ok: true, message: "O tópico já está na extremidade do módulo." };
  }

  const reordered = [...siblings];
  const [moved] = reordered.splice(index, 1);
  reordered.splice(swapIndex, 0, moved!);

  for (let i = 0; i < reordered.length; i++) {
    const item = reordered[i]!;
    if (item.sort_order !== i + 1) {
      const { error: updErr } = await supabase
        .from("topics")
        .update({ sort_order: i + 1 })
        .eq("id", item.id)
        .eq("user_id", userId);
      if (updErr) {
        return { ok: false, message: "Falha ao salvar a nova ordenação do tópico." };
      }
    }
  }

  revalidateRoadmapRoutes();
  return { ok: true, message: "Ordem dos tópicos atualizada." };
}

export async function archiveTopicAction(input: {
  roadmapId: string;
  topicId: string;
}): Promise<RoadmapActionResult> {
  const parsed = topicActionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Tópico inválido." };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { roadmapId, topicId } = parsed.data;

  const [modulesRes, topicsRes, depsRes] = await Promise.all([
    supabase
      .from("modules")
      .select("id")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId)
      .is("archived_at", null),
    supabase
      .from("topics")
      .select("id, module_id")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId)
      .is("archived_at", null),
    supabase
      .from("topic_dependencies")
      .select("topic_id, prerequisite_topic_id")
      .eq("user_id", userId)
      .eq("roadmap_id", roadmapId),
  ]);

  if (modulesRes.error || topicsRes.error || depsRes.error) {
    return { ok: false, message: "Falha ao validar dependências do tópico." };
  }

  const activeModuleIds = new Set((modulesRes.data ?? []).map((m) => m.id));
  const activeTopicIds = (topicsRes.data ?? [])
    .filter((t) => activeModuleIds.has(t.module_id))
    .map((t) => t.id);

  const check = validateArchiveTopic(topicId, activeTopicIds, depsRes.data ?? []);
  if (!check.allowed) {
    return {
      ok: false,
      message: check.message ?? "Existem tópicos ativos dependendo deste tópico.",
    };
  }

  const { error } = await supabase
    .from("topics")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", topicId)
    .eq("roadmap_id", roadmapId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: "Não foi possível arquivar o tópico." };
  }

  await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  revalidateRoadmapRoutes();
  return {
    ok: true,
    message: "Tópico arquivado com histórico de progresso preservado.",
  };
}

export async function restoreTopicAction(input: {
  roadmapId: string;
  topicId: string;
}): Promise<RoadmapActionResult> {
  const parsed = topicActionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Tópico inválido." };
  }

  const auth = await getAuthenticatedContext();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { data: topicRow } = await supabase
    .from("topics")
    .select("id, module_id")
    .eq("id", parsed.data.topicId)
    .eq("roadmap_id", parsed.data.roadmapId)
    .eq("user_id", userId)
    .single();

  if (!topicRow) {
    return { ok: false, message: "Tópico não encontrado." };
  }

  const { data: parentModule } = await supabase
    .from("modules")
    .select("archived_at")
    .eq("id", topicRow.module_id)
    .eq("user_id", userId)
    .single();

  if (!parentModule || parentModule.archived_at !== null) {
    return {
      ok: false,
      message: "Restaure o módulo pai antes de restaurar este tópico.",
    };
  }

  const { error } = await supabase
    .from("topics")
    .update({ archived_at: null })
    .eq("id", parsed.data.topicId)
    .eq("roadmap_id", parsed.data.roadmapId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: "Não foi possível restaurar o tópico." };
  }

  await syncRoadmapProgressStatuses(supabase, userId, parsed.data.roadmapId);
  revalidateRoadmapRoutes();
  return { ok: true, message: "Tópico restaurado e disponibilidade recalculada." };
}
