import type { Metadata } from "next";
import { TracksWorkspace } from "@/features/roadmaps/components/tracks-workspace";
import { listUserRoadmaps } from "@/features/roadmaps/repositories/roadmap-repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Trilhas",
};

export const dynamic = "force-dynamic";

export default async function TracksPage() {
  const { userId } = await requireAuthenticatedUser();
  const roadmaps = await listUserRoadmaps(userId);

  return <TracksWorkspace roadmaps={roadmaps} />;
}
