import { describe, expect, it } from "vitest";
import {
  buildSafeEvidenceStoragePath,
  isOwnedEvidencePath,
  MAX_EVIDENCE_SIZE_BYTES,
  validateEvidenceFile,
} from "@/features/assessments/domain/evidence";

describe("assessments evidence validation (Storage privado e segurança de arquivos)", () => {
  it("aceita PNG, PDF e Markdown válidos verificando assinatura binária (magic bytes)", () => {
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(
      validateEvidenceFile({
        fileName: "evidencia-processos.png",
        mimeType: "image/png",
        sizeBytes: 24500,
        headerBytes: pngHeader,
      }).ok,
    ).toBe(true);

    const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
    expect(
      validateEvidenceFile({
        fileName: "relatorio-so21.pdf",
        mimeType: "application/pdf",
        sizeBytes: 120000,
        headerBytes: pdfHeader,
      }).ok,
    ).toBe(true);

    expect(
      validateEvidenceFile({
        fileName: "saida-comandos.md",
        mimeType: "",
        sizeBytes: 1024,
      }).ok,
    ).toBe(true);
  });

  it("bloqueia arquivos acima de 5 MB, extensões perigosas, MIME incompatível e magic bytes falsificados", () => {
    expect(
      validateEvidenceFile({
        fileName: "enorme.png",
        mimeType: "image/png",
        sizeBytes: MAX_EVIDENCE_SIZE_BYTES + 1,
      }).ok,
    ).toBe(false);

    expect(
      validateEvidenceFile({
        fileName: "payload.html",
        mimeType: "text/html",
        sizeBytes: 512,
      }).ok,
    ).toBe(false);

    expect(
      validateEvidenceFile({
        fileName: "script.exe",
        mimeType: "application/octet-stream",
        sizeBytes: 1024,
      }).ok,
    ).toBe(false);

    // PNG falso contendo HTML malicioso no cabeçalho
    const fakePng = new TextEncoder().encode("<script>alert(1)</script>");
    const forgedRes = validateEvidenceFile({
      fileName: "falso.png",
      mimeType: "image/png",
      sizeBytes: 500,
      headerBytes: fakePng,
    });
    expect(forgedRes.ok).toBe(false);
    expect(forgedRes.message).toContain("assinatura");
  });

  it("gera caminho seguro sem path traversal e valida estritamente propriedade do diretório do usuário", () => {
    const userId = "00000000-0000-4000-8000-000000000001";
    const otherUserId = "00000000-0000-4000-8000-000000000099";
    const activityId = "00000000-0000-4000-8000-000000000201";

    const safePath = buildSafeEvidenceStoragePath(
      userId,
      activityId,
      "../../Evidência Sensível #1!.PNG",
      "abc-123",
    );

    expect(safePath).toBe(`${userId}/${activityId}/abc-123-evidencia-sensivel-1.png`);
    expect(isOwnedEvidencePath(safePath, userId)).toBe(true);
    expect(isOwnedEvidencePath(safePath, otherUserId)).toBe(false);
    expect(isOwnedEvidencePath(`${userId}/../${otherUserId}/a.png`, userId)).toBe(
      false,
    );
    expect(isOwnedEvidencePath(`/${userId}/${activityId}/a.png`, userId)).toBe(false);
  });
});
