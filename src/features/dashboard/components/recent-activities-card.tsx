import Link from "next/link";
import { Activity, ArrowRight, Bookmark, CheckCircle2, FileCheck2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export interface RecentActivityItem {
  id: string;
  kind: "completion" | "assessment" | "library";
  actionText: string;
  targetTitle: string;
  relativeTime: string;
}

interface RecentActivitiesCardProps {
  activities: readonly RecentActivityItem[];
}

export function RecentActivitiesCard({ activities }: RecentActivitiesCardProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>Atividades Recentes</CardTitle>
        <Link
          href="/diario"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--accent-cyan)] transition-colors hover:text-[var(--accent-primary)]"
        >
          <span>Ver Todas</span>
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>

      <CardContent className="flex-1">
        {activities.length === 0 ? (
          <EmptyState
            compact
            icon={<Activity aria-hidden="true" className="h-5 w-5" />}
            title="Ainda não há atividades"
            description="Suas conclusões de tópicos, avaliações realizadas e itens adicionados à biblioteca aparecerão aqui conforme você avançar."
          />
        ) : (
          <ul className="space-y-3.5">
            {activities.map((item) => {
              const Icon =
                item.kind === "completion"
                  ? CheckCircle2
                  : item.kind === "assessment"
                    ? FileCheck2
                    : Bookmark;
              const iconTone =
                item.kind === "completion"
                  ? "bg-[var(--status-success-soft)] text-[var(--status-success)]"
                  : "bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]";

              return (
                <li key={item.id} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${iconTone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[var(--text-secondary)]">
                      {item.actionText}
                    </p>
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {item.targetTitle}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {item.relativeTime}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
