import { describe, expect, it, vi } from "vitest";

const revalidatePathMock = vi.fn();
const getUserMock = vi.fn();
const selectMock = vi.fn();
const eqMock = vi.fn(() => ({ select: selectMock }));
const updateMock = vi.fn(() => ({ eq: eqMock }));
const fromMock = vi.fn(() => ({ update: updateMock }));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: getUserMock },
    from: fromMock,
  })),
}));

import { updateProfileAction } from "@/features/settings/actions";

function createFormData(displayName: string, roleTitle: string): FormData {
  const fd = new FormData();
  fd.set("displayName", displayName);
  fd.set("roleTitle", roleTitle);
  return fd;
}

describe("updateProfileAction", () => {
  it("retorna erro de validação por campo sem consultar o Supabase", async () => {
    const result = await updateProfileAction(
      { status: "idle" },
      createFormData("J", ""),
    );

    expect(result.status).toBe("error");
    expect(result.fieldErrors?.displayName).toBeDefined();
    expect(result.fieldErrors?.roleTitle).toBeDefined();
    expect(getUserMock).not.toHaveBeenCalled();
  });

  it("rejeita atualização quando não há sessão autenticada", async () => {
    getUserMock.mockResolvedValueOnce({
      data: { user: null },
      error: null,
    });

    const result = await updateProfileAction(
      { status: "idle" },
      createFormData("Josué Trajano", "Analista SOC N1"),
    );

    expect(result.status).toBe("error");
    expect(fromMock).not.toHaveBeenCalled();
  });

  it("atualiza somente o perfil do usuário autenticado e revalida o layout", async () => {
    getUserMock.mockResolvedValueOnce({
      data: { user: { id: "user-uuid-123" } },
      error: null,
    });
    selectMock.mockResolvedValueOnce({
      data: [{ id: "user-uuid-123" }],
      error: null,
    });

    const result = await updateProfileAction(
      { status: "idle" },
      createFormData("Josué Trajano", "Analista SOC N1"),
    );

    expect(result.status).toBe("success");
    expect(fromMock).toHaveBeenCalledWith("profiles");
    expect(updateMock).toHaveBeenCalledWith({
      display_name: "Josué Trajano",
      role_title: "Analista SOC N1",
    });
    expect(eqMock).toHaveBeenCalledWith("id", "user-uuid-123");
    expect(revalidatePathMock).toHaveBeenCalledWith("/", "layout");
    expect(revalidatePathMock).toHaveBeenCalledWith("/configuracoes");
  });
});
