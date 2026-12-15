import Link from "next/link";
import { ArrowRight, Award } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  unlockedAtLabel: string;
}

interface RecentAchievementsCardProps {
  achievements: readonly AchievementItem[];
}

export function RecentAchievementsCard({ achievements }: RecentAchievementsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Conquistas Recentes</CardTitle>
        <Link
          href="/recursos"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--accent-cyan)] transition-colors hover:text-[var(--accent-primary)]"
        >
          <span>Ver Todas</span>
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        {achievements.length === 0 ? (
          <div className="flex items-start gap-3 rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/50 p-3.5">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--status-warning)]/30 bg-[var(--status-warning-soft)] text-[var(--status-warning)]"
            >
              <Award className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-medium text-[var(--text-primary)]">
                Nenhuma conquista desbloqueada ainda
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                Marcos de evolução reais serão exibidos aqui conforme sua jornada
                avançar.
              </p>
            </div>
          </div>
        ) : (
          <ul className="space-y-3">
            {achievements.map((item) => (
              <li key={item.id} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--status-warning)]/30 bg-[var(--status-warning-soft)] text-[var(--status-warning)]"
                >
                  <Award className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {item.description}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {item.unlockedAtLabel}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
