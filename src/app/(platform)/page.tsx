import type { Metadata } from "next";
import { DashboardContent } from "@/features/dashboard/components/dashboard-content";
import { getPrimaryRoadmapViewModel } from "@/features/roadmaps/repositories/roadmap-repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Início",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { userId } = await requireAuthenticatedUser();
  const primaryRoadmap = await getPrimaryRoadmapViewModel(userId);

  return <DashboardContent roadmap={primaryRoadmap} />;
}
