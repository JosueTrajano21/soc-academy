import { NextResponse, type NextRequest } from "next/server";
import {
  EVIDENCE_BUCKET_ID,
  isOwnedEvidencePath,
} from "@/features/assessments/domain/evidence";
import { signedEvidenceUrlSchema } from "@/features/assessments/schemas";
import { getAuthenticatedApiUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

const SIGNED_URL_TTL_SECONDS = 120;

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedApiUser();
  if (!auth) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para consultar evidências privadas." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Corpo JSON inválido." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = signedEvidenceUrlSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Caminho de evidência inválido." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  // Strict anti-IDOR / anti-traversal boundary check before calling Storage
  if (!isOwnedEvidencePath(parsed.data.path, auth.userId)) {
    return NextResponse.json(
      { error: "Acesso negado a este arquivo de evidência." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from(EVIDENCE_BUCKET_ID)
    .createSignedUrl(parsed.data.path, SIGNED_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) {
    return NextResponse.json(
      { error: "Não foi possível gerar link temporário para esta evidência." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      signedUrl: data.signedUrl,
      expiresInSeconds: SIGNED_URL_TTL_SECONDS,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
