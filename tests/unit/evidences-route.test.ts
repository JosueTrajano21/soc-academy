import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const getAuthenticatedApiUserMock = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getAuthenticatedApiUser: () => getAuthenticatedApiUserMock(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));

import { POST as uploadEvidencePost } from "@/app/api/evidences/route";
import { POST as signedUrlPost } from "@/app/api/evidences/signed-url/route";

const USER_ID = "00000000-0000-4000-8000-000000000001";
const OTHER_USER_ID = "00000000-0000-4000-8000-000000000099";

beforeEach(() => {
  getAuthenticatedApiUserMock.mockReset();
});

describe("API de Evidências Privadas (/api/evidences e /api/evidences/signed-url)", () => {
  it("retorna HTTP 401 com Cache-Control no-store para requisições não autenticadas", async () => {
    getAuthenticatedApiUserMock.mockResolvedValue(null);

    const uploadReq = new NextRequest("http://localhost:3000/api/evidences", {
      method: "POST",
    });
    const uploadRes = await uploadEvidencePost(uploadReq);
    expect(uploadRes.status).toBe(401);
    expect(uploadRes.headers.get("Cache-Control")).toBe("no-store, max-age=0");

    const signedReq = new NextRequest(
      "http://localhost:3000/api/evidences/signed-url",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: `${USER_ID}/act-1/file.png` }),
      },
    );
    const signedRes = await signedUrlPost(signedReq);
    expect(signedRes.status).toBe(401);
    expect(signedRes.headers.get("Cache-Control")).toBe("no-store, max-age=0");
  });

  it("bloqueia HTTP 403 (anti-IDOR e anti-traversal) ao solicitar URL assinada de arquivo de outro usuário", async () => {
    getAuthenticatedApiUserMock.mockResolvedValue({ userId: USER_ID });

    const crossUserReq = new NextRequest(
      "http://localhost:3000/api/evidences/signed-url",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: `${OTHER_USER_ID}/00000000-0000-4000-8000-000000000201/secret.png`,
        }),
      },
    );
    const crossUserRes = await signedUrlPost(crossUserReq);
    expect(crossUserRes.status).toBe(403);

    const traversalReq = new NextRequest(
      "http://localhost:3000/api/evidences/signed-url",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: `${USER_ID}/../${OTHER_USER_ID}/secret.png`,
        }),
      },
    );
    const traversalRes = await signedUrlPost(traversalReq);
    expect(traversalRes.status).toBe(403);
  });
});
