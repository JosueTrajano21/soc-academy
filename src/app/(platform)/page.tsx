import type { Metadata } from "next";
import { DailyTipsCard } from "@/features/dashboard/components/daily-tips-card";
import { EditorialQuoteCard } from "@/features/dashboard/components/editorial-quote-card";
import { HeroBanner } from "@/features/dashboard/components/hero-banner";
import {
  KpiMetricsRow,
  type DashboardKpiData,
} from "@/features/dashboard/components/kpi-metrics-row";
import { NextStepsCard } from "@/features/dashboard/components/next-steps-card";
import { OverallProgressCard } from "@/features/dashboard/components/overall-progress-card";
import { QuickResourcesCard } from "@/features/dashboard/components/quick-resources-card";
import { RecentAchievementsCard } from "@/features/dashboard/components/recent-achievements-card";
import { RecentActivitiesCard } from "@/features/dashboard/components/recent-activities-card";
import { RoadmapPreviewCard } from "@/features/dashboard/components/roadmap-preview-card";

export const metadata: Metadata = {
  title: "Início",
};

export const dynamic = "force-dynamic";

const EMPTY_KPI_DATA: DashboardKpiData = {
  roadmapProgressPercent: null,
  availableCoursesCount: null,
  unlockedAchievementsCount: null,
  totalStudyHours: null,
};

export default function DashboardPage() {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
      {/* Coluna principal esquerda (conforme composição da referência oficial) */}
      <div className="min-w-0 space-y-5">
        <HeroBanner />

        <KpiMetricsRow data={EMPTY_KPI_DATA} />

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <RoadmapPreviewCard items={[]} />
          <RecentActivitiesCard activities={[]} />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <DailyTipsCard />
          <NextStepsCard recommendations={[]} />
        </div>
      </div>

      {/* Coluna lateral direita */}
      <aside aria-label="Resumo lateral" className="min-w-0 space-y-5">
        <OverallProgressCard progressPercent={null} />
        <RecentAchievementsCard achievements={[]} />
        <QuickResourcesCard />
        <EditorialQuoteCard />
      </aside>
    </div>
  );
}
