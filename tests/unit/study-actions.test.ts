import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePathMock = vi.fn();
const getUserMock = vi.fn();

const USER_ID = "00000000-0000-4000-8000-000000000001";
const TOPIC_ID = "00000000-0000-4000-8000-000000000101";

type Row = Record<string, unknown>;
type TableName = "topics" | "topic_contents" | "resources" | "topic_resources";

let db: Record<TableName, Row[]>;

function resetDb() {
  db = {
    topics: [{ id: TOPIC_ID, user_id: USER_ID, archived_at: null }],
    topic_contents: [],
    resources: [],
    topic_resources: [],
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
    is: (col: string, val: unknown) => {
      filters.push((row) => (row[col] ?? null) === val);
      return builder;
    },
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
});
