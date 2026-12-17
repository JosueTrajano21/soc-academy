import type { ActivityEvidenceFile } from "./types";

export const EVIDENCE_BUCKET_ID = "activity-evidences";
export const MAX_EVIDENCE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_EVIDENCE_FILES_PER_SUBMISSION = 5;

export const ALLOWED_EVIDENCE_MIME_TYPES = new Set<string>([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/json",
]);

export const EXTENSION_TO_ALLOWED_MIMES: Record<string, readonly string[]> = {
  png: ["image/png"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  webp: ["image/webp"],
  pdf: ["application/pdf"],
  txt: ["text/plain"],
  md: ["text/markdown", "text/plain"],
  json: ["application/json", "text/plain"],
};

export interface EvidenceValidationResult {
  ok: boolean;
  message?: string;
  extension?: string;
  normalizedMimeType?: string;
}

function hasPrefix(bytes: Uint8Array, prefix: readonly number[]): boolean {
  if (bytes.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i += 1) {
    if (bytes[i] !== prefix[i]) return false;
  }
  return true;
}

function verifyBinaryMagicBytes(ext: string, headerBytes?: Uint8Array): boolean {
  if (!headerBytes) return true;
  if (ext === "png") {
    return hasPrefix(headerBytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  }
  if (ext === "jpg" || ext === "jpeg") {
    return hasPrefix(headerBytes, [0xff, 0xd8, 0xff]);
  }
  if (ext === "pdf") {
    return hasPrefix(headerBytes, [0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
  }
  if (ext === "webp") {
    return (
      headerBytes.length >= 12 &&
      hasPrefix(headerBytes, [0x52, 0x49, 0x46, 0x46]) &&
      headerBytes[8] === 0x57 &&
      headerBytes[9] === 0x45 &&
      headerBytes[10] === 0x42 &&
      headerBytes[11] === 0x50
    );
  }
  return true;
}

/**
 * Validates uploaded evidence file metadata and binary signatures (magic bytes)
 * against strict security allowlists.
 */
export function validateEvidenceFile(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  headerBytes?: Uint8Array;
}): EvidenceValidationResult {
  const trimmedName = params.fileName.trim();
  if (!trimmedName || trimmedName.length > 180) {
    return { ok: false, message: "Nome de arquivo inválido." };
  }

  if (params.sizeBytes <= 0) {
    return { ok: false, message: "O arquivo de evidência está vazio." };
  }

  if (params.sizeBytes > MAX_EVIDENCE_SIZE_BYTES) {
    return {
      ok: false,
      message: "O arquivo excede o limite máximo permitido de 5 MB.",
    };
  }

  const dotIdx = trimmedName.lastIndexOf(".");
  if (dotIdx <= 0 || dotIdx === trimmedName.length - 1) {
    return {
      ok: false,
      message:
        "O arquivo precisa possuir uma extensão permitida (.png, .jpg, .webp, .pdf, .txt, .md ou .json).",
    };
  }

  const ext = trimmedName.slice(dotIdx + 1).toLowerCase();
  const allowedMimesForExt = EXTENSION_TO_ALLOWED_MIMES[ext];
  if (!allowedMimesForExt) {
    return {
      ok: false,
      message: `Extensão .${ext} não permitida. Utilize PNG, JPG, WEBP, PDF, TXT, MD ou JSON.`,
    };
  }

  const rawMime = params.mimeType.trim().toLowerCase().split(";")[0] ?? "";
  // Some browsers send empty MIME type for .md files; normalize strictly when extension is .md
  const normalizedMime = rawMime === "" && ext === "md" ? "text/markdown" : rawMime;

  if (
    !ALLOWED_EVIDENCE_MIME_TYPES.has(normalizedMime) ||
    !allowedMimesForExt.includes(normalizedMime)
  ) {
    return {
      ok: false,
      message: `Tipo MIME (${normalizedMime || "desconhecido"}) incompatível com a extensão .${ext}.`,
    };
  }

  if (!verifyBinaryMagicBytes(ext, params.headerBytes)) {
    return {
      ok: false,
      message: `O conteúdo binário do arquivo não corresponde à assinatura esperada de .${ext}.`,
    };
  }

  return {
    ok: true,
    extension: ext,
    normalizedMimeType: normalizedMime,
  };
}

/**
 * Generates a deterministic, path-traversal-proof Storage object key strictly scoped
 * under `${userId}/${activityId}/`.
 */
export function buildSafeEvidenceStoragePath(
  userId: string,
  activityId: string,
  originalFileName: string,
  uniqueToken: string,
): string {
  const dotIdx = originalFileName.lastIndexOf(".");
  const rawBase = dotIdx > 0 ? originalFileName.slice(0, dotIdx) : originalFileName;
  const rawExt = dotIdx > 0 ? originalFileName.slice(dotIdx + 1).toLowerCase() : "bin";
  const safeExt = EXTENSION_TO_ALLOWED_MIMES[rawExt] ? rawExt : "txt";

  const safeBase =
    rawBase
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "evidencia";

  const safeToken = uniqueToken.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 36);
  return `${userId}/${activityId}/${safeToken}-${safeBase}.${safeExt}`;
}

/**
 * Verifies that a Storage object path strictly belongs to the authenticated user's
 * isolated root folder and contains no traversal sequences.
 */
export function isOwnedEvidencePath(path: string, userId: string): boolean {
  if (!path || !userId) return false;
  if (path.includes("..") || path.includes("\\") || path.startsWith("/")) {
    return false;
  }
  const segments = path.split("/");
  if (segments.length !== 3) return false;
  return segments[0] === userId && segments[1]!.length >= 8 && segments[2]!.length >= 5;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function parseEvidenceFilesJson(raw: unknown): ActivityEvidenceFile[] {
  if (!Array.isArray(raw)) return [];
  const items: ActivityEvidenceFile[] = [];
  for (const entry of raw) {
    if (
      entry &&
      typeof entry === "object" &&
      "path" in entry &&
      "fileName" in entry &&
      "mimeType" in entry &&
      "sizeBytes" in entry &&
      "uploadedAt" in entry &&
      typeof entry.path === "string" &&
      typeof entry.fileName === "string" &&
      typeof entry.mimeType === "string" &&
      typeof entry.sizeBytes === "number" &&
      typeof entry.uploadedAt === "string"
    ) {
      items.push({
        path: entry.path,
        fileName: entry.fileName,
        mimeType: entry.mimeType,
        sizeBytes: entry.sizeBytes,
        uploadedAt: entry.uploadedAt,
      });
    }
  }
  return items;
}
