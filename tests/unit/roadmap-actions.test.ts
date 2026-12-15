import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePathMock = vi.fn();
const getUserMock = vi.fn();

const USER_ID = "00000000-0000-4000-8000-000000000001";
const ROADMAP_ID = "00000000-0000-4000-8000-000000000010";
const MODULE_ID = "00000000-0000-4000-8000-000000000020";
const TOPIC_1_ID = "00000000-0000-4000-8000-000000000101";
const TOPIC_2_ID = "00000000-0000-4000-8000-000000000102";
const DEP_ID = "00000000-0000-4000-8000-000000000201";
const NOW = "2026-12-15T05:00:00.000Z";

type Row = Record<string, unknown>;

type TableName = "modules" | "topics" | "topic_dependencies" | "topic_progress";

let db: Record<TableName, Row[]>;

function resetDb() {
  db = {
    modules: [
      {
        id: MODULE_ID,
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        code: "M01",
        title: "Sistemas Operacionais",
        description: "",
        practical_focus: "",
        sort_order: 1,
        archived_at: null,
        created_at: NOW,
        updated_at: NOW,
      },
    ],
    topics: [
      {
        id: TOPIC_1_ID,
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        module_id: MODULE_ID,
        code: "1.1",
        slug: "1-1-so",
        title: "Arquitetura de SO",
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
        id: TOPIC_2_ID,
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        module_id: MODULE_ID,
        code: "1.2",
        slug: "1-2-linux",
        title: "Linux Essencial",
        description: "",
        objective: "",
        difficulty: "beginner",
        estimated_minutes: 90,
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
        id: DEP_ID,
        user_id: USER_ID,
        roadmap_id: ROADMAP_ID,
        topic_id: TOPIC_2_ID,
        prerequisite_topic_id: TOPIC_1_ID,
        created_at: NOW,
      },
    ],
    topic_progress: [
      {
        id: "prog-1",
        user_id: USER_ID,
        topic_id: TOPIC_1_ID,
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
        id: "prog-2",
        user_id: USER_ID,
        topic_id: TOPIC_2_ID,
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
  };
}

function createQueryBuilder(table: string) {
  const tableKey = table as TableName;
  let op: "select" | "insert" | "update" | "delete" = "select";
  let payload: Row | null = null;
  const filters: Array<(row: Row) => boolean> = [];
  let expectSingle = false;

  const execute = () => {
    const rows = db[tableKey] ?? [];

    if (op === "insert" && payload) {
      const inserted: Row = {
        id: `gen-${Math.random().toString(16).slice(2, 10)}`,
        ...payload,
      };
      rows.push(inserted);
      return { data: expectSingle ? inserted : [inserted], error: null };
    }

    const matched = rows.filter((row) => filters.every((fn) => fn(row)));

    if (op === "update" && payload) {
      for (const row of matched) {
        Object.assign(row, payload);
      }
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
    is: (col: string, val: unknown) => {
      filters.push((row) => (row[col] ?? null) === val);
      return builder;
    },
    order: () => builder,
    limit: () => builder,
    single: () => {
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
  addTopicDependencyAction,
  archiveTopicAction,
  manualUnlockTopicAction,
  toggleTheoryCompletionAction,
} from "@/features/roadmaps/actions";

beforeEach(() => {
  resetDb();
  revalidatePathMock.mockReset();
  getUserMock.mockReset();
  getUserMock.mockResolvedValue({ data: { user: { id: USER_ID } }, error: null });
});

describe("Fluxos integrados das Server Actions de Roadmaps", () => {
  it("bloqueia operações sem sessão autenticada", async () => {
    getUserMock.mockResolvedValueOnce({ data: { user: null }, error: null });

    const res = await toggleTheoryCompletionAction({
      roadmapId: ROADMAP_ID,
      topicId: TOPIC_1_ID,
      completed: true,
    });

    expect(res.ok).toBe(false);
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it("conclui pré-requisito 1.1, desbloqueia 1.2 automaticamente e revalida Dashboard e Roadmap", async () => {
    const res = await toggleTheoryCompletionAction({
      roadmapId: ROADMAP_ID,
      topicId: TOPIC_1_ID,
      completed: true,
    });

    expect(res.ok).toBe(true);
    expect(res.data?.status).toBe("completed");

    const prog1 = db.topic_progress.find((p) => p.topic_id === TOPIC_1_ID);
    const prog2 = db.topic_progress.find((p) => p.topic_id === TOPIC_2_ID);

    expect(prog1?.status).toBe("completed");
    expect(prog1?.completed_at).toBeTruthy();
    expect(prog2?.status).toBe("available");

    expect(revalidatePathMock).toHaveBeenCalledWith("/");
    expect(revalidatePathMock).toHaveBeenCalledWith("/roadmap");
    expect(revalidatePathMock).toHaveBeenCalledWith("/trilhas");
  });

  it("rejeita criação de dependência circular no servidor sem alterar o banco", async () => {
    // 1.2 já depende de 1.1; tentar fazer 1.1 depender de 1.2 gera ciclo
    const res = await addTopicDependencyAction({
      roadmapId: ROADMAP_ID,
      topicId: TOPIC_1_ID,
      prerequisiteTopicId: TOPIC_2_ID,
    });

    expect(res.ok).toBe(false);
    expect(res.message).toMatch(/circular/i);
    expect(db.topic_dependencies).toHaveLength(1);
  });

  it("registra liberação manual com justificativa e trilha de auditoria", async () => {
    const res = await manualUnlockTopicAction({
      roadmapId: ROADMAP_ID,
      topicId: TOPIC_2_ID,
      reason: "Experiência prévia comprovada com administração Linux em produção.",
    });

    expect(res.ok).toBe(true);

    const prog2 = db.topic_progress.find((p) => p.topic_id === TOPIC_2_ID);
    expect(prog2?.manual_unlock).toBe(true);
    expect(prog2?.manual_unlocked_by).toBe(USER_ID);
    expect(prog2?.status).toBe("available");
    expect(Array.isArray(prog2?.manual_unlock_audit)).toBe(true);
    expect((prog2?.manual_unlock_audit as unknown[]).length).toBe(1);
  });

  it("impede arquivamento de tópico com dependentes ativos e arquiva folha preservando histórico", async () => {
    // 1.1 tem 1.2 dependendo dele -> deve bloquear
    const blocked = await archiveTopicAction({
      roadmapId: ROADMAP_ID,
      topicId: TOPIC_1_ID,
    });
    expect(blocked.ok).toBe(false);
    expect(db.topics.find((t) => t.id === TOPIC_1_ID)?.archived_at).toBeNull();

    // 1.2 é folha -> arquivamento lógico sem apagar topic_progress
    const allowed = await archiveTopicAction({
      roadmapId: ROADMAP_ID,
      topicId: TOPIC_2_ID,
    });
    expect(allowed.ok).toBe(true);
    expect(db.topics.find((t) => t.id === TOPIC_2_ID)?.archived_at).toBeTruthy();
    expect(db.topic_progress.find((p) => p.topic_id === TOPIC_2_ID)).toBeDefined();
  });
});
