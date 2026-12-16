import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuthenticatedApiUserMock = vi.fn();
const searchUserWorkspaceMock = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getAuthenticatedApiUser: () => getAuthenticatedApiUserMock(),
}));

vi.mock("@/features/search/repositories/search-repository", () => ({
  searchUserWorkspace: (...args: unknown[]) => searchUserWorkspaceMock(...args),
}));

import { GET } from "@/app/api/search/route";

describe("GET /api/search", () => {
  beforeEach(() => {
    getAuthenticatedApiUserMock.mockReset();
    searchUserWorkspaceMock.mockReset();
  });

  it("bloqueia acesso não autenticado com HTTP 401 e Cache-Control no-store", async () => {
    getAuthenticatedApiUserMock.mockResolvedValue(null);

    const req = new NextRequest("http://localhost:3000/api/search?q=UEFI");
    const res = await GET(req);
    const body = (await res.json()) as { error?: string };

    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store, max-age=0");
    expect(body.error).toMatch(/autenticação obrigatória/i);
    expect(searchUserWorkspaceMock).not.toHaveBeenCalled();
  });

  it("retorna resultados reais apenas para o usuário autenticado com categoria sanitizada", async () => {
    getAuthenticatedApiUserMock.mockResolvedValue({
      userId: "user-123",
      email: "josuedev.trajano@gmail.com",
      profile: { id: "user-123" },
    });
    searchUserWorkspaceMock.mockResolvedValue({
      query: "UEFI",
      category: "content",
      total: 1,
      counts: {
        all: 1,
        topic: 0,
        content: 1,
        resource: 0,
        course_track: 0,
        navigation: 0,
      },
      results: [
        {
          id: "content-1",
          kind: "content",
          category: "content",
          groupLabel: "Conteúdos Publicados",
          title:
            "F1.1 — Hardware, Arquitetura de Computadores e Fluxo de Inicialização",
          subtitle: "UEFI e Secure Boot.",
          href: "/estudos/e01-hardware-arquitetura-computadores-inicializacao",
          external: false,
          score: 100,
        },
      ],
    });

    const req = new NextRequest(
      "http://localhost:3000/api/search?q=%20UEFI%20&category=content",
    );
    const res = await GET(req);
    const body = (await res.json()) as { total: number; query: string };

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store, max-age=0");
    expect(searchUserWorkspaceMock).toHaveBeenCalledWith("user-123", "UEFI", "content");
    expect(body.total).toBe(1);
    expect(body.query).toBe("UEFI");
  });
});
