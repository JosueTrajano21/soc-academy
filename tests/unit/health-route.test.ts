import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  it("retorna HTTP 200 com headers anti-cache e payload de saúde válido", async () => {
    const response = await GET();
    const body = (await response.json()) as {
      status: string;
      service: string;
      version: string;
      phase: string;
      timestamp: string;
    };

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store, max-age=0");
    expect(body.status).toBe("ok");
    expect(body.service).toBe("soc-academy");
    expect(body.version).toBe("0.7.0");
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
  });
});
