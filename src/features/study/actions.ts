"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database.types";
import type { TopicStatus } from "@/features/roadmaps/domain/types";
import { syncRoadmapProgressStatuses } from "@/features/roadmaps/repositories/progress-sync";
import {
  estimateReadingMinutes,
  sanitizeExternalUrl,
} from "@/features/study/domain/markdown";
import {
  archiveTopicContentSchema,
  createResourceSchema,
  linkTopicResourceSchema,
  resourceIdSchema,
  toggleLessonCompletionSchema,
  unlinkTopicResourceSchema,
  updateResourceSchema,
  upsertTopicContentSchema,
} from "@/features/study/schemas";

export interface StudyActionResult<T = undefined> {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
  data?: T;
}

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

function revalidateStudyRoutes() {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/roadmap");
  revalidatePath("/cursos");
  revalidatePath("/biblioteca");
  revalidatePath("/estudos", "layout");
}

async function getAuthClient() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false as const,
      result: {
        ok: false,
        message: "Sessão expirada. Faça login novamente para continuar.",
      },
    };
  }

  return { ok: true as const, supabase, userId: user.id };
}

// ---------------------------------------------------------------------------
// Topic Content Editorial Actions (draft / published / archived, versioned)
// ---------------------------------------------------------------------------

export async function saveTopicContentAction(input: {
  topicId: string;
  status: "draft" | "published";
  summary: string;
  bodyMarkdown: string;
  learningObjectives: string[];
  keyTakeaways: string[];
  estimatedReadMinutes: number | null;
  editorialNotes?: string;
}): Promise<
  StudyActionResult<{ id: string; version: number; status: "draft" | "published" }>
> {
  const parsed = upsertTopicContentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ??
        "Revise os campos do conteúdo educacional antes de salvar.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const data = parsed.data;

  // Verify topic exists and belongs to the authenticated user
  const { data: topicRow } = await supabase
    .from("topics")
    .select("id")
    .eq("id", data.topicId)
    .eq("user_id", userId)
    .is("archived_at", null)
    .single();

  if (!topicRow) {
    return { ok: false, message: "Tópico ativo não encontrado para este usuário." };
  }

  const { data: existing } = await supabase
    .from("topic_contents")
    .select("id, version, status, published_at")
    .eq("user_id", userId)
    .eq("topic_id", data.topicId)
    .is("archived_at", null)
    .maybeSingle();

  const nowIso = new Date().toISOString();
  const resolvedMinutes =
    data.estimatedReadMinutes ?? estimateReadingMinutes(data.bodyMarkdown);
  const nextPublishedAt =
    data.status === "published" ? (existing?.published_at ?? nowIso) : null;

  if (existing) {
    const nextVersion =
      existing.status === "published" || data.status === "published"
        ? existing.version + 1
        : existing.version;

    const { error: updateErr } = await supabase
      .from("topic_contents")
      .update({
        status: data.status,
        version: nextVersion,
        summary: data.summary,
        body_markdown: data.bodyMarkdown,
        learning_objectives: data.learningObjectives as unknown as NonNullable<Json>,
        key_takeaways: data.keyTakeaways as unknown as NonNullable<Json>,
        estimated_read_minutes: resolvedMinutes,
        editorial_notes: data.editorialNotes,
        published_at: nextPublishedAt,
      })
      .eq("id", existing.id)
      .eq("user_id", userId);

    if (updateErr) {
      return { ok: false, message: "Não foi possível atualizar o conteúdo do tópico." };
    }

    revalidateStudyRoutes();
    return {
      ok: true,
      message:
        data.status === "published"
          ? `Conteúdo publicado na versão v${nextVersion}. O histórico de progresso foi preservado.`
          : "Rascunho salvo em preparação (não visível como conteúdo publicado).",
      data: { id: existing.id, version: nextVersion, status: data.status },
    };
  }

  const { data: inserted, error: insertErr } = await supabase
    .from("topic_contents")
    .insert({
      user_id: userId,
      topic_id: data.topicId,
      status: data.status,
      version: 1,
      summary: data.summary,
      body_markdown: data.bodyMarkdown,
      learning_objectives: data.learningObjectives as unknown as NonNullable<Json>,
      key_takeaways: data.keyTakeaways as unknown as NonNullable<Json>,
      estimated_read_minutes: resolvedMinutes,
      editorial_notes: data.editorialNotes,
      published_at: nextPublishedAt,
    })
    .select("id")
    .single();

  if (insertErr || !inserted) {
    return { ok: false, message: "Não foi possível salvar o conteúdo do tópico." };
  }

  revalidateStudyRoutes();
  return {
    ok: true,
    message:
      data.status === "published"
        ? "Conteúdo publicado com sucesso (v1)."
        : "Rascunho criado em estado de preparação.",
    data: { id: inserted.id, version: 1, status: data.status },
  };
}

export async function archiveTopicContentAction(input: {
  contentId: string;
  topicId: string;
}): Promise<StudyActionResult> {
  const parsed = archiveTopicContentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Identificador de conteúdo inválido." };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { error } = await supabase
    .from("topic_contents")
    .update({
      status: "archived",
      archived_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.contentId)
    .eq("topic_id", parsed.data.topicId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: "Não foi possível arquivar o conteúdo." };
  }

  revalidateStudyRoutes();
  return {
    ok: true,
    message:
      "Conteúdo arquivado logicamente. O histórico de aprendizagem do tópico permanece intacto.",
  };
}

// ---------------------------------------------------------------------------
// Library Resource CRUD & N:N Topic Linking
// ---------------------------------------------------------------------------

export async function createResourceAction(input: {
  title: string;
  description: string;
  url: string;
  institution: string;
  sourceLabel: string;
  category:
    | "official_docs"
    | "security_tools"
    | "technical_guides"
    | "frameworks"
    | "courses_platforms"
    | "reference_articles"
    | "labs_practice";
  materialType:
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
  level?: "beginner" | "intermediate" | "advanced";
  language?: "pt-BR" | "en" | "es";
  isOfficial?: boolean;
  topicIds?: string[];
  relationRole?:
    "primary_reference" | "official_doc" | "complementary" | "practice_lab";
}): Promise<StudyActionResult<{ id: string }>> {
  const parsed = createResourceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ??
        "Revise os dados do recurso antes de salvar.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const safeUrl = sanitizeExternalUrl(parsed.data.url);
  if (!safeUrl) {
    return {
      ok: false,
      message: "URL inválida. Informe um endereço HTTP ou HTTPS válido.",
      fieldErrors: { url: "Protocolo não permitido." },
    };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { data: inserted, error } = await supabase
    .from("resources")
    .insert({
      user_id: userId,
      title: parsed.data.title,
      description: parsed.data.description,
      url: safeUrl,
      institution: parsed.data.institution,
      source_label: parsed.data.sourceLabel,
      category: parsed.data.category,
      material_type: parsed.data.materialType,
      level: parsed.data.level,
      language: parsed.data.language,
      is_official: parsed.data.isOfficial,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return {
      ok: false,
      message:
        error?.code === "23505"
          ? "Já existe um recurso ativo cadastrado com esta URL na Biblioteca."
          : "Não foi possível cadastrar o recurso na Biblioteca.",
    };
  }

  if (parsed.data.topicIds.length > 0) {
    const uniqueTopicIds = Array.from(new Set(parsed.data.topicIds));
    for (let i = 0; i < uniqueTopicIds.length; i++) {
      await supabase.from("topic_resources").insert({
        user_id: userId,
        topic_id: uniqueTopicIds[i]!,
        resource_id: inserted.id,
        relation_role: parsed.data.relationRole,
        sort_order: i + 1,
      });
    }
  }

  revalidateStudyRoutes();
  return {
    ok: true,
    message: "Recurso adicionado à Biblioteca com sucesso.",
    data: { id: inserted.id },
  };
}

export async function updateResourceAction(input: {
  resourceId: string;
  title: string;
  description: string;
  url: string;
  institution: string;
  sourceLabel: string;
  category:
    | "official_docs"
    | "security_tools"
    | "technical_guides"
    | "frameworks"
    | "courses_platforms"
    | "reference_articles"
    | "labs_practice";
  materialType:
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
  level: "beginner" | "intermediate" | "advanced";
  language: "pt-BR" | "en" | "es";
  isOfficial: boolean;
}): Promise<StudyActionResult> {
  const parsed = updateResourceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Revise os campos do recurso.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const safeUrl = sanitizeExternalUrl(parsed.data.url);
  if (!safeUrl) {
    return { ok: false, message: "URL inválida. Use apenas HTTP ou HTTPS." };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { data, error } = await supabase
    .from("resources")
    .update({
      title: parsed.data.title,
      description: parsed.data.description,
      url: safeUrl,
      institution: parsed.data.institution,
      source_label: parsed.data.sourceLabel,
      category: parsed.data.category,
      material_type: parsed.data.materialType,
      level: parsed.data.level,
      language: parsed.data.language,
      is_official: parsed.data.isOfficial,
    })
    .eq("id", parsed.data.resourceId)
    .eq("user_id", userId)
    .select("id");

  if (error || !data || data.length === 0) {
    return {
      ok: false,
      message:
        error?.code === "23505"
          ? "Já existe outro recurso ativo utilizando esta URL."
          : "Não foi possível atualizar o recurso.",
    };
  }

  revalidateStudyRoutes();
  return { ok: true, message: "Recurso atualizado com sucesso." };
}

export async function archiveResourceAction(input: {
  resourceId: string;
}): Promise<StudyActionResult> {
  const parsed = resourceIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Recurso inválido." };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { error } = await supabase
    .from("resources")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", parsed.data.resourceId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: "Não foi possível arquivar o recurso." };
  }

  revalidateStudyRoutes();
  return { ok: true, message: "Recurso arquivado com histórico preservado." };
}

export async function restoreResourceAction(input: {
  resourceId: string;
}): Promise<StudyActionResult> {
  const parsed = resourceIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Recurso inválido." };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { error } = await supabase
    .from("resources")
    .update({ archived_at: null })
    .eq("id", parsed.data.resourceId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: "Não foi possível restaurar o recurso." };
  }

  revalidateStudyRoutes();
  return { ok: true, message: "Recurso restaurado na Biblioteca." };
}

export async function linkTopicResourceAction(input: {
  topicId: string;
  resourceId: string;
  relationRole: "primary_reference" | "official_doc" | "complementary" | "practice_lab";
}): Promise<StudyActionResult> {
  const parsed = linkTopicResourceSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Dados inválidos para vincular recurso ao tópico." };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { error } = await supabase.from("topic_resources").insert({
    user_id: userId,
    topic_id: parsed.data.topicId,
    resource_id: parsed.data.resourceId,
    relation_role: parsed.data.relationRole,
    sort_order: 10,
  });

  if (error) {
    return {
      ok: false,
      message:
        error.code === "23505"
          ? "Este recurso já está vinculado ao tópico selecionado."
          : "Não foi possível vincular o recurso ao tópico.",
    };
  }

  revalidateStudyRoutes();
  return { ok: true, message: "Recurso vinculado ao tópico com sucesso." };
}

export async function unlinkTopicResourceAction(input: {
  linkId: string;
}): Promise<StudyActionResult> {
  const parsed = unlinkTopicResourceSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Identificador de vínculo inválido." };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { error } = await supabase
    .from("topic_resources")
    .delete()
    .eq("id", parsed.data.linkId)
    .eq("user_id", userId);

  if (error) {
    return { ok: false, message: "Não foi possível remover o vínculo." };
  }

  revalidateStudyRoutes();
  return { ok: true, message: "Vínculo entre recurso e tópico removido." };
}

// ---------------------------------------------------------------------------
// Granular Modular Lesson Progress (integrated with Phase 5 Roadmap DAG)
// ---------------------------------------------------------------------------

export async function toggleLessonCompletionAction(input: {
  roadmapId: string;
  topicId: string;
  lessonId: string;
  completed: boolean;
}): Promise<
  StudyActionResult<{
    lessonCompleted: boolean;
    completedLessons: number;
    totalLessons: number;
    progressPercent: number;
    topicStatus: TopicStatus;
    unlockedDependents: boolean;
  }>
> {
  const parsed = toggleLessonCompletionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dados inválidos para atualizar o progresso da lição.",
      fieldErrors: mapZodErrors(parsed.error.issues),
    };
  }

  const auth = await getAuthClient();
  if (!auth.ok) return auth.result;

  const { supabase, userId } = auth;
  const { roadmapId, topicId, lessonId, completed } = parsed.data;

  // 1. Validate live prerequisite state using authoritative Phase 5 engine
  const statusesBefore = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const currentTopicStatus = statusesBefore.get(topicId);

  if (!currentTopicStatus) {
    return { ok: false, message: "Tópico ativo não encontrado neste roadmap." };
  }

  if (currentTopicStatus === "locked") {
    return {
      ok: false,
      message:
        "Este tópico está bloqueado por pré-requisitos pendentes. Conclua os pré-requisitos antes de registrar progresso nas lições.",
    };
  }

  // 2. Verify lesson belongs to topic/user and is published
  const { data: lessonRow } = await supabase
    .from("topic_lessons")
    .select("id, status, published_at, archived_at")
    .eq("id", lessonId)
    .eq("topic_id", topicId)
    .eq("user_id", userId)
    .is("archived_at", null)
    .maybeSingle();

  if (!lessonRow || lessonRow.status !== "published" || !lessonRow.published_at) {
    return {
      ok: false,
      message: "Lição publicada não encontrada para este tópico.",
    };
  }

  // 3. Upsert granular lesson progress row
  const nowIso = new Date().toISOString();
  const { error: upsertErr } = await supabase.from("lesson_progress").upsert(
    {
      user_id: userId,
      topic_id: topicId,
      lesson_id: lessonId,
      completed,
      completed_at: completed ? nowIso : null,
    },
    { onConflict: "user_id,lesson_id" },
  );

  if (upsertErr) {
    return {
      ok: false,
      message: "Não foi possível salvar o progresso da lição.",
    };
  }

  // 4. Recount active published lessons and completed lessons for this topic
  const [lessonsRes, progressRes, topicProgressRes] = await Promise.all([
    supabase
      .from("topic_lessons")
      .select("id")
      .eq("user_id", userId)
      .eq("topic_id", topicId)
      .eq("status", "published")
      .not("published_at", "is", null)
      .is("archived_at", null),
    supabase
      .from("lesson_progress")
      .select("lesson_id, completed")
      .eq("user_id", userId)
      .eq("topic_id", topicId)
      .eq("completed", true),
    supabase
      .from("topic_progress")
      .select("started_at, theory_completed, theory_completed_at")
      .eq("user_id", userId)
      .eq("topic_id", topicId)
      .maybeSingle(),
  ]);

  const activeLessonIds = new Set((lessonsRes.data ?? []).map((row) => row.id));
  const totalLessons = activeLessonIds.size;
  const completedLessons = (progressRes.data ?? []).filter((row) =>
    activeLessonIds.has(row.lesson_id),
  ).length;
  const progressPercent =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const allLessonsCompleted = totalLessons > 0 && completedLessons === totalLessons;

  const existingTp = topicProgressRes.data;
  const wasCompleted = currentTopicStatus === "completed";

  // 5. Synchronize topic_progress cleanly with Phase 5 DAG engine
  if (completed) {
    const updatePayload: {
      started_at: string;
      theory_completed?: boolean;
      theory_completed_at?: string | null;
    } = {
      started_at: existingTp?.started_at ?? nowIso,
    };

    if (allLessonsCompleted) {
      updatePayload.theory_completed = true;
      updatePayload.theory_completed_at = existingTp?.theory_completed_at ?? nowIso;
    }

    await supabase
      .from("topic_progress")
      .update(updatePayload)
      .eq("user_id", userId)
      .eq("topic_id", topicId);
  } else if (existingTp?.theory_completed && !allLessonsCompleted) {
    // Reopening a lesson explicitly reopens theory completion so DAG remains honest
    await supabase
      .from("topic_progress")
      .update({
        theory_completed: false,
        theory_completed_at: null,
      })
      .eq("user_id", userId)
      .eq("topic_id", topicId);
  }

  const statusesAfter = await syncRoadmapProgressStatuses(supabase, userId, roadmapId);
  const nextTopicStatus = statusesAfter.get(topicId) ?? currentTopicStatus;
  const unlockedDependents = !wasCompleted && nextTopicStatus === "completed";

  revalidateStudyRoutes();
  revalidatePath("/trilhas");

  let message: string;
  if (completed && unlockedDependents) {
    message = `Todas as ${totalLessons} lições concluídas! Tópico concluído no Roadmap e pré-requisitos dependentes atualizados automaticamente.`;
  } else if (completed && allLessonsCompleted) {
    message = `Todas as ${totalLessons} lições concluídas! Progresso teórico registrado com sucesso.`;
  } else if (completed) {
    message = `Lição concluída (${completedLessons} de ${totalLessons} · ${progressPercent}%).`;
  } else {
    message = `Lição reaberta (${completedLessons} de ${totalLessons} · ${progressPercent}%).`;
  }

  return {
    ok: true,
    message,
    data: {
      lessonCompleted: completed,
      completedLessons,
      totalLessons,
      progressPercent,
      topicStatus: nextTopicStatus,
      unlockedDependents,
    },
  };
}
