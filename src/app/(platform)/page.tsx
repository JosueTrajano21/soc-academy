import type { Metadata } from "next";
import { getRecentAssessmentAndLabActivities } from "@/features/assessments/repositories/assessments-repository";
import { DashboardContent } from "@/features/dashboard/components/dashboard-content";
import { getPrimaryRoadmapViewModel } from "@/features/roadmaps/repositories/roadmap-repository";
import { getActiveContentSummaryByTopicId } from "@/features/study/repositories/study-repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Início",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { userId } = await requireAuthenticatedUser();
  const [primaryRoadmap, contentSummaryByTopicId, recentActivities] = await Promise.all(
    [
      getPrimaryRoadmapViewModel(userId),
      getActiveContentSummaryByTopicId(userId),
      getRecentAssessmentAndLabActivities(userId, 5),
    ],
  );

  const publishedTopicIds = Object.values(contentSummaryByTopicId)
    .filter((item) => item.isPublished)
    .map((item) => item.topic_id);

  return (
    <DashboardContent
      roadmap={primaryRoadmap}
      publishedTopicIds={publishedTopicIds}
      recentActivities={recentActivities}
    />
  );
}
