import type { Metadata } from "next";
import { LibraryWorkspace } from "@/features/study/components/library-workspace";
import { getLibraryCatalog } from "@/features/study/repositories/study-repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Biblioteca",
};

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const { userId } = await requireAuthenticatedUser();
  const catalog = await getLibraryCatalog(userId);

  return <LibraryWorkspace catalog={catalog} />;
}
