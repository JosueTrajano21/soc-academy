import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePathMock = vi.fn();
const getUserMock = vi.fn();

const USER_ID = "00000000-0000-4000-8000-000000000001";
const ROADMAP_ID = "00000000-0000-4000-8000-000000000010";
const MODULE_ID = "00000000-0000-4000-8000-000000000020";
const TOPIC_ID = "00000000-0000-4000-8000-000000000101";
const LOCKED_TOPIC_ID = "00000000-0000-4000-8000-000000000102";
const LESSON_1_ID = "00000000-0000-4000-8000-000000000201";
const LESSON_2_ID = "00000000-0000-4000-8000-000000000202";
const NOW = "2026-12-17T03:00:00.000Z";

type Row = Record<string, unknown>;
type TableName =
  | "modules"
  | "topics"
  | "topic_dependencies"
  | "topic_progress"
  | "topic_contents"
  | "topic_lessons"
  | "lesson_progress"
  | "resources"
  | "topic_resources";

let db: Record<TableName, Row[]>;

function resetDb() {
  db = {
    modules: [
      {
        id: MODULE_ID,
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        sort_order: 1,
        archived_at: null,
      },
    ],
    topics: [
      {
        id: TOPIC_ID,
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        module_id: MODULE_ID,
        code: "F1.1",
        slug: "e01-hardware",
        title: "Hardware",
        description: "",
        objective: "",
        difficulty: "beginner",
        estimated_minutes: 90,
        require_theory: true,
        require_activity: false,
        require_assessment: false,
        sort_order: 1,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
      {
        id: LOCKED_TOPIC_ID,
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        module_id: MODULE_ID,
        code: "F1.2",
        slug: "e01-binario",
        title: "Binário",
        description: "",
        objective: "",
        difficulty: "beginner",
        estimated_minutes: 60,
        require_theory: true,
        require_activity: false,
        require_assessment: false,
        sort_order: 2,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
    ],
    topic_dependencies: [
      {
        id: "00000000-0000-4000-8000-000000000301",
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        topic_id: LOCKED_TOPIC_ID,
        prerequisite_topic_id: TOPIC_ID,
        created_at: NOW,
      },
    ],
    topic_progress: [
      {
        id: "00000000-0000-4000-8000-000000000401",
        user_id: USER_ID,
        topic_id: TOPIC_ID,
        status: "available",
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
        created_at: NOW,
        updated_at: NOW,
      },
      {
        id: "00000000-0000-4000-8000-000000000402",
        user_id: USER_ID,
        topic_id: LOCKED_TOPIC_ID,
        status: "locked",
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
        created_at: NOW,
        updated_at: NOW,
      },
    ],
    topic_contents: [],
    topic_lessons: [
      {
        id: LESSON_1_ID,
        user_id: USER_ID,
        topic_id: TOPIC_ID,
        slug: "licao-1",
        title: "Lição 1",
        status: "published",
        published_at: NOW,
        archived_at: null,
      },
      {
        id: LESSON_2_ID,
        user_id: USER_ID,
        topic_id: TOPIC_ID,
        slug: "licao-2",
        title: "Lição 2",
        status: "published",
        published_at: NOW,
        archived_at: null,
      },
    ],
    lesson_progress: [],
    resources: [],
    topic_resources: [],
  };
}

function createQueryBuilder(table: string) {
  const tableKey = table as TableName;
  let op: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  let payload: Row | null = null;
  const filters: Array<(row: Row) => boolean> = [];
  let expectSingle = false;

  const execute = () => {
    const rows = db[tableKey] ?? [];
    if (op === "insert" && payload) {
      const inserted: Row = {
        id: `00000000-0000-4000-8000-${String(rows.length + 1).padStart(12, "0")}`,
        ...payload,
      };
      rows.push(inserted);
      return { data: expectSingle ? inserted : [inserted], error: null };
    }

    if (op === "upsert" && payload) {
      const existing = rows.find(
        (r) => r.user_id === payload!.user_id && r.lesson_id === payload!.lesson_id,
      );
      if (existing) {
        Object.assign(existing, payload);
        return { data: expectSingle ? existing : [existing], error: null };
      }
      const inserted: Row = {
        id: `00000000-0000-4000-8000-${String(rows.length + 1).padStart(12, "0")}`,
        ...payload,
      };
      rows.push(inserted);
      return { data: expectSingle ? inserted : [inserted], error: null };
    }

    const matched = rows.filter((row) => filters.every((fn) => fn(row)));

    if (op === "update" && payload) {
      for (const row of matched) Object.assign(row, payload);
      return { data: expectSingle ? (matched[0] ?? null) : matched, error: null };
    }

    if (op === "delete") {
      db[tableKey] = rows.filter((row) => !filters.every((fn) => fn(row)));
      return { data: matched, error: null };
    }

    return {
      data: expectSingle ? (matched[0] ?? null) : [...matched],
      error: null,
    };
  };

  const builder = {
    select: () => builder,
    insert: (row: Row) => {
      op = "insert";
      payload = row;
      return builder;
    },
    upsert: (row: Row) => {
      op = "upsert";
      payload = row;
      return builder;
    },
    update: (patch: Row) => {
      op = "update";
      payload = patch;
      return builder;
    },
    delete: () => {
      op = "delete";
      return builder;
    },
    eq: (col: string, val: unknown) => {
      filters.push((row) => row[col] === val);
      return builder;
    },
    in: (col: string, vals: unknown[]) => {
      filters.push((row) => vals.includes(row[col]));
      return builder;
    },
    not: (col: string, operator: string, val: unknown) => {
      if (operator === "is" && val === null) {
        filters.push((row) => row[col] !== null && row[col] !== undefined);
      }
      return builder;
    },
    is: (col: string, val: unknown) => {
      filters.push((row) => (row[col] ?? null) === val);
      return builder;
    },
    order: () => builder,
    single: () => {
      expectSingle = true;
      return Promise.resolve(execute());
    },
    maybeSingle: () => {
      expectSingle = true;
      return Promise.resolve(execute());
    },
    then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) =>
      Promise.resolve(execute()).then(resolve, reject),
  };

  return builder;
}

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: getUserMock },
    from: (table: string) => createQueryBuilder(table),
  })),
}));

import {
  archiveTopicContentAction,
  createResourceAction,
  saveTopicContentAction,
  toggleLessonCompletionAction,
  unlinkTopicResourceAction,
} from "@/features/study/actions";

beforeEach(() => {
  resetDb();
  revalidatePathMock.mockReset();
  getUserMock.mockReset();
  getUserMock.mockResolvedValue({ data: { user: { id: USER_ID } }, error: null });
});

describe("Server Actions de Conteúdo Educacional e Biblioteca", () => {
  it("bloqueia operações sem usuário autenticado", async () => {
    getUserMock.mockResolvedValueOnce({ data: { user: null }, error: null });

    const res = await saveTopicContentAction({
      topicId: TOPIC_ID,
      status: "draft",
      summary: "Teste",
      bodyMarkdown: "",
      learningObjectives: [],
      keyTakeaways: [],
      estimatedReadMinutes: null,
    });

    expect(res.ok).toBe(false);
    expect(db.topic_contents).toHaveLength(0);
  });

  it("cria rascunho, publica incrementando versão e arquiva logicamente sem apagar registro", async () => {
    const draftRes = await saveTopicContentAction({
      topicId: TOPIC_ID,
      status: "draft",
      summary: "Rascunho inicial",
      bodyMarkdown: "Em redação",
      learningObjectives: [],
      keyTakeaways: [],
      estimatedReadMinutes: null,
    });
    expect(draftRes.ok).toBe(true);
    expect(draftRes.data?.status).toBe("draft");
    expect(draftRes.data?.version).toBe(1);

    const publishRes = await saveTopicContentAction({
      topicId: TOPIC_ID,
      status: "published",
      summary: "Conteúdo revisado",
      bodyMarkdown: "Explicação técnica aprofundada sobre arquitetura de SO. ".repeat(
        5,
      ),
      learningObjectives: ["Compreender processos e permissões no Windows e Linux."],
      keyTakeaways: ["User Mode isola espaço de memória virtual."],
      estimatedReadMinutes: 30,
    });
    expect(publishRes.ok).toBe(true);
    expect(publishRes.data?.status).toBe("published");
    expect(publishRes.data?.version).toBe(2);
    expect(db.topic_contents[0]?.published_at).toBeTruthy();

    const archiveRes = await archiveTopicContentAction({
      contentId: String(db.topic_contents[0]?.id),
      topicId: TOPIC_ID,
    });
    expect(archiveRes.ok).toBe(true);
    expect(db.topic_contents[0]?.status).toBe("archived");
    expect(db.topic_contents[0]?.archived_at).toBeTruthy();
    expect(revalidatePathMock).toHaveBeenCalledWith("/cursos");
    expect(revalidatePathMock).toHaveBeenCalledWith("/roadmap");
  });

  it("cadastra recurso validado com vínculo N:N ao tópico e permite desvincular com segurança", async () => {
    const res = await createResourceAction({
      title: "Microsoft Learn — User Mode and Kernel Mode",
      description: "Documentação oficial sobre separação entre modos de execução.",
      url: "https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/user-mode-and-kernel-mode",
      institution: "Microsoft Learn",
      sourceLabel: "Documentação Oficial",
      category: "official_docs",
      materialType: "documentation",
      topicIds: [TOPIC_ID],
      relationRole: "primary_reference",
    });

    expect(res.ok).toBe(true);
    expect(db.resources).toHaveLength(1);
    expect(db.topic_resources).toHaveLength(1);
    expect(revalidatePathMock).toHaveBeenCalledWith("/biblioteca");

    const linkId = String(db.topic_resources[0]?.id);
    const unlinkRes = await unlinkTopicResourceAction({ linkId });
    expect(unlinkRes.ok).toBe(true);
    expect(db.topic_resources).toHaveLength(0);
    // Recurso original permanece preservado
    expect(db.resources).toHaveLength(1);
  });

  it("bloqueia conclusão de lição em tópico bloqueado e desbloqueia dependentes ao concluir 100% das lições", async () => {
    // 1. Tópico bloqueado (F1.2) não pode registrar conclusão
    const blockedRes = await toggleLessonCompletionAction({
      roadmapId: ROADMAP_ID,
      topicId: LOCKED_TOPIC_ID,
      lessonId: LESSON_1_ID,
      completed: true,
    });
    expect(blockedRes.ok).toBe(false);
    expect(blockedRes.message).toContain("bloqueado");

    // 2. Concluir Lição 1 de 2 em F1.1 avança o tópico para in_progress sem concluir ainda
    const firstRes = await toggleLessonCompletionAction({
      roadmapId: ROADMAP_ID,
      topicId: TOPIC_ID,
      lessonId: LESSON_1_ID,
      completed: true,
    });
    expect(firstRes.ok).toBe(true);
    expect(firstRes.data?.completedLessons).toBe(1);
    expect(firstRes.data?.totalLessons).toBe(2);
    expect(firstRes.data?.progressPercent).toBe(50);
    expect(firstRes.data?.topicStatus).toBe("in_progress");
    expect(firstRes.data?.unlockedDependents).toBe(false);

    // 3. Concluir Lição 2 de 2 em F1.1 conclui F1.1 automaticamente e desbloqueia F1.2!
    const secondRes = await toggleLessonCompletionAction({
      roadmapId: ROADMAP_ID,
      topicId: TOPIC_ID,
      lessonId: LESSON_2_ID,
      completed: true,
    });
    expect(secondRes.ok).toBe(true);
    expect(secondRes.data?.completedLessons).toBe(2);
    expect(secondRes.data?.progressPercent).toBe(100);
    expect(secondRes.data?.topicStatus).toBe("completed");
    expect(secondRes.data?.unlockedDependents).toBe(true);
    expect(db.topic_progress.find((r) => r.topic_id === LOCKED_TOPIC_ID)?.status).toBe(
      "available",
    );
  });
});
