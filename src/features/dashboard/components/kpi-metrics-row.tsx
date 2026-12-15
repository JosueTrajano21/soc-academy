import { BookOpen, Clock, Target, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";

export interface DashboardKpiData {
  roadmapProgressPercent: number | null;
  roadmapSubtitle?: string;
  availableCoursesCount: number | null;
  unlockedAchievementsCount: number | null;
  totalStudyHours: number | null;
}

interface KpiMetricsRowProps {
  data: DashboardKpiData;
}

export function KpiMetricsRow({ data }: KpiMetricsRowProps) {
  const roadmapDisplay =
    data.roadmapProgressPercent === null
      ? "0%"
      : `${Math.round(data.roadmapProgressPercent)}%`;

  const coursesDisplay =
    data.availableCoursesCount === null ? "0" : String(data.availableCoursesCount);

  const achievementsDisplay =
    data.unlockedAchievementsCount === null
      ? "0"
      : String(data.unlockedAchievementsCount);

  const studyHoursDisplay =
    data.totalStudyHours === null ? "0h" : `${data.totalStudyHours}h`;

  return (
    <section
      aria-label="Indicadores de progresso"
      className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* 1. Roadmap */}
      <Card className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]">
            <Target aria-hidden="true" className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[var(--text-secondary)]">Roadmap</p>
            <p className="mt-0.5 text-xl font-bold tracking-tight text-[var(--text-primary)]">
              {roadmapDisplay}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {data.roadmapProgressPercent === null
                ? "Ainda não há dados"
                : (data.roadmapSubtitle ?? "Concluído")}
            </p>
            <ProgressBar
              value={data.roadmapProgressPercent ?? 0}
              label="Progresso do roadmap"
              className="mt-2"
            />
          </div>
        </div>
      </Card>

      {/* 2. Cursos */}
      <Card className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]">
            <BookOpen aria-hidden="true" className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[var(--text-secondary)]">Cursos</p>
            <p className="mt-0.5 text-xl font-bold tracking-tight text-[var(--text-primary)]">
              {coursesDisplay}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {data.availableCoursesCount === null
                ? "Ainda não há dados"
                : "Disponíveis"}
            </p>
          </div>
        </div>
      </Card>

      {/* 3. Conquistas */}
      <Card className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--status-warning)]/30 bg-[var(--status-warning-soft)] text-[var(--status-warning)]">
            <Trophy aria-hidden="true" className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[var(--text-secondary)]">Conquistas</p>
            <p className="mt-0.5 text-xl font-bold tracking-tight text-[var(--text-primary)]">
              {achievementsDisplay}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {data.unlockedAchievementsCount === null
                ? "Ainda não há dados"
                : "Desbloqueadas"}
            </p>
          </div>
        </div>
      </Card>

      {/* 4. Tempo de Estudo */}
      <Card className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]">
            <Clock aria-hidden="true" className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[var(--text-secondary)]">Tempo de Estudo</p>
            <p className="mt-0.5 text-xl font-bold tracking-tight text-[var(--text-primary)]">
              {studyHoursDisplay}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {data.totalStudyHours === null ? "Ainda não há dados" : "Total"}
            </p>
          </div>
        </div>
      </Card>
    </section>
  );
}
