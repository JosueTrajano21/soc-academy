import { DailyTipsCard } from "@/features/dashboard/components/daily-tips-card";
import { EditorialQuoteCard } from "@/features/dashboard/components/editorial-quote-card";
import { HeroBanner } from "@/features/dashboard/components/hero-banner";
import { KpiMetricsRow } from "@/features/dashboard/components/kpi-metrics-row";
import { NextStepsCard } from "@/features/dashboard/components/next-steps-card";
import { OverallProgressCard } from "@/features/dashboard/components/overall-progress-card";
import { QuickResourcesCard } from "@/features/dashboard/components/quick-resources-card";
import { RecentAchievementsCard } from "@/features/dashboard/components/recent-achievements-card";
import {
  RecentActivitiesCard,
  type RecentActivityItem,
} from "@/features/dashboard/components/recent-activities-card";
import { RoadmapPreviewCard } from "@/features/dashboard/components/roadmap-preview-card";
import { buildDashboardRoadmapSnapshot } from "@/features/dashboard/mappers";
import type { RoadmapViewModel } from "@/features/roadmaps/domain/types";

interface DashboardContentProps {
  roadmap: RoadmapViewModel | null;
  publishedTopicIds?: readonly string[];
  recentActivities?: readonly RecentActivityItem[];
}

export function DashboardContent({
  roadmap,
  publishedTopicIds,
  recentActivities = [],
}: DashboardContentProps) {
  const snapshot = buildDashboardRoadmapSnapshot(roadmap, publishedTopicIds);

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
      {/* Coluna principal esquerda (conforme composição da referência oficial) */}
      <div className="min-w-0 space-y-5">
        <HeroBanner />

        <KpiMetricsRow data={snapshot.kpiData} />

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <RoadmapPreviewCard
            items={snapshot.previewItems}
            roadmapTitle={snapshot.roadmapTitle}
            summaryText={snapshot.roadmapSummaryText}
            totalModulesCount={snapshot.totalModulesCount}
          />
          <RecentActivitiesCard activities={recentActivities} />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <DailyTipsCard />
          <NextStepsCard recommendations={snapshot.nextSteps} />
        </div>
      </div>

      {/* Coluna lateral direita */}
      <aside aria-label="Resumo lateral" className="min-w-0 space-y-5">
        <OverallProgressCard
          progressPercent={snapshot.overallProgressPercent}
          summaryText={snapshot.overallSummaryText}
        />
        <RecentAchievementsCard achievements={[]} />
        <QuickResourcesCard />
        <EditorialQuoteCard />
      </aside>
    </div>
  );
}
