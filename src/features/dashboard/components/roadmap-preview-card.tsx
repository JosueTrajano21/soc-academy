import Link from "next/link";
import { ArrowRight, Check, CircleDot, Lock, Map, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress-bar";

export type RoadmapPreviewStatus = "completed" | "in_progress" | "available" | "locked";

export interface RoadmapPreviewItem {
  id: string;
  code?: string;
  title: string;
  status: RoadmapPreviewStatus;
  progressPercent: number;
  completedTopics?: number;
  totalTopics?: number;
}

interface RoadmapPreviewCardProps {
  items: readonly RoadmapPreviewItem[];
  roadmapTitle?: string;
  summaryText?: string;
  totalModulesCount?: number;
}

const STATUS_META: Record<
  RoadmapPreviewStatus,
  { label: string; icon: typeof Check; circleClass: string }
> = {
  completed: {
    label: "Concluído",
    icon: Check,
    circleClass: "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white",
  },
  in_progress: {
    label: "Em andamento",
    icon: Play,
    circleClass:
      "border-[var(--accent-cyan)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]",
  },
  available: {
    label: "Disponível",
    icon: CircleDot,
    circleClass:
      "border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]",
  },
  locked: {
    label: "Bloqueado",
    icon: Lock,
    circleClass:
      "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--status-locked)]",
  },
};

export function RoadmapPreviewCard({
  items,
  roadmapTitle,
  summaryText,
  totalModulesCount,
}: RoadmapPreviewCardProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>Meu Roadmap</CardTitle>
          <CardDescription className="mt-0.5 truncate">
            {roadmapTitle ?? "Continue de onde parou e mantenha sua evolução."}
          </CardDescription>
          {summaryText ? (
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">{summaryText}</p>
          ) : null}
        </div>
        <Link
          href="/roadmap"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--accent-cyan)] transition-colors hover:text-[var(--accent-primary)]"
        >
          <span>Ver Completo</span>
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>

      <CardContent className="flex-1">
        {items.length === 0 ? (
          <EmptyState
            icon={<Map aria-hidden="true" className="h-5 w-5" />}
            title="Nenhum módulo ativo no roadmap ainda"
            description="Crie ou restaure módulos no Roadmap para acompanhar sua trilha de estudos."
            action={
              <Link
                href="/roadmap"
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                <span>Abrir Roadmap</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            <ol className="relative space-y-4 pl-1">
              {items.map((item, index) => {
                const meta = STATUS_META[item.status];
                const Icon = meta.icon;
                const isLast = index === items.length - 1;

                return (
                  <li key={item.id} className="relative flex items-start gap-3.5">
                    {!isLast ? (
                      <span
                        aria-hidden="true"
                        className="absolute left-3.5 top-7 h-[calc(100%+0.5rem)] w-px bg-[var(--border-subtle)]"
                      />
                    ) : null}

                    <span
                      aria-hidden="true"
                      className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${meta.circleClass}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>

                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {item.code ? (
                            <span className="mr-1.5 font-mono text-xs text-[var(--accent-cyan)]">
                              {item.code}
                            </span>
                          ) : null}
                          {item.title}
                        </p>
                        <Badge
                          variant={
                            item.status === "completed"
                              ? "success"
                              : item.status === "in_progress"
                                ? "accent"
                                : item.status === "available"
                                  ? "default"
                                  : "muted"
                          }
                        >
                          {meta.label}
                        </Badge>
                      </div>

                      {item.status === "in_progress" ? (
                        <div className="mt-2 space-y-1">
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            Em andamento · {item.progressPercent}%
                          </p>
                          <ProgressBar
                            value={item.progressPercent}
                            label={`Progresso em ${item.title}`}
                          />
                        </div>
                      ) : (
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {item.status === "completed"
                            ? "Concluído · 100%"
                            : typeof item.completedTopics === "number" &&
                                typeof item.totalTopics === "number"
                              ? `${meta.label} · ${item.completedTopics}/${item.totalTopics} tópicos`
                              : meta.label}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>

            {typeof totalModulesCount === "number" &&
            totalModulesCount > items.length ? (
              <div className="border-t border-[var(--border-subtle)] pt-2.5 text-right">
                <Link
                  href="/roadmap"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-cyan)] hover:text-[var(--accent-primary)]"
                >
                  <span>
                    Exibindo {items.length} de {totalModulesCount} módulos ativos
                  </span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
