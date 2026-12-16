import { NextResponse, type NextRequest } from "next/server";
import {
  parseSearchCategory,
  sanitizeSearchQuery,
} from "@/features/search/domain/search-engine";
import { searchUserWorkspace } from "@/features/search/repositories/search-repository";
import { getAuthenticatedApiUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function GET(request: NextRequest) {
  const auth = await getAuthenticatedApiUser();
  if (!auth) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para acessar a busca global." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const query = sanitizeSearchQuery(request.nextUrl.searchParams.get("q"));
  const category = parseSearchCategory(request.nextUrl.searchParams.get("category"));

  try {
    const payload = await searchUserWorkspace(auth.userId, query, category);
    return NextResponse.json(payload, { status: 200, headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível concluir a busca no momento." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
