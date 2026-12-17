import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  buildSafeEvidenceStoragePath,
  EVIDENCE_BUCKET_ID,
  validateEvidenceFile,
} from "@/features/assessments/domain/evidence";
import { getAuthenticatedApiUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

const uuidSchema = z.string().uuid();

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedApiUser();
  if (!auth) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para enviar evidências." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Formato de envio inválido. Utilize multipart/form-data." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const rawActivityId = formData.get("activityId");
  const fileEntry = formData.get("file");

  if (
    typeof rawActivityId !== "string" ||
    !uuidSchema.safeParse(rawActivityId).success
  ) {
    return NextResponse.json(
      { error: "Identificador de atividade inválido." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      { error: "Selecione um arquivo de evidência válido para envio." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const supabase = await createSupabaseServerClient();

  // Verify user owns this active published activity and parent topic is not locked
  const { data: activityRow } = await supabase
    .from("activities")
    .select("id, topic_id, status, archived_at")
    .eq("id", rawActivityId)
    .eq("user_id", auth.userId)
    .eq("status", "published")
    .is("archived_at", null)
    .maybeSingle();

  if (!activityRow) {
    return NextResponse.json(
      { error: "Atividade prática ativa não encontrada." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const { data: topicProgressRow } = await supabase
    .from("topic_progress")
    .select("status")
    .eq("user_id", auth.userId)
    .eq("topic_id", activityRow.topic_id)
    .maybeSingle();

  if (!topicProgressRow || topicProgressRow.status === "locked") {
    return NextResponse.json(
      {
        error:
          "Este tópico está bloqueado por pré-requisitos. Conclua os pré-requisitos antes de enviar evidências.",
      },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const arrayBuffer = await fileEntry.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const headerBytes = bytes.slice(0, 16);

  const validation = validateEvidenceFile({
    fileName: fileEntry.name,
    mimeType: fileEntry.type,
    sizeBytes: bytes.byteLength,
    headerBytes,
  });

  if (!validation.ok || !validation.normalizedMimeType) {
    return NextResponse.json(
      { error: validation.message ?? "Arquivo de evidência inválido." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const storagePath = buildSafeEvidenceStoragePath(
    auth.userId,
    activityRow.id,
    fileEntry.name,
    randomUUID(),
  );

  const { error: uploadError } = await supabase.storage
    .from(EVIDENCE_BUCKET_ID)
    .upload(storagePath, bytes, {
      contentType: validation.normalizedMimeType,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      {
        error: "Não foi possível armazenar o arquivo de evidência no Storage privado.",
      },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      evidence: {
        path: storagePath,
        fileName: fileEntry.name.trim().slice(0, 180),
        mimeType: validation.normalizedMimeType,
        sizeBytes: bytes.byteLength,
        uploadedAt: new Date().toISOString(),
      },
    },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}
