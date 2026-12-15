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
  title: string;
  status: RoadmapPreviewStatus;
  progressPercent: number;
}

interface RoadmapPreviewCardProps {
  items: readonly RoadmapPreviewItem[];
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

export function RoadmapPreviewCard({ items }: RoadmapPreviewCardProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div>
          <CardTitle>Meu Roadmap</CardTitle>
          <CardDescription className="mt-0.5">
            Continue de onde parou e mantenha sua evolução.
          </CardDescription>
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
            description="A estrutura visual do roadmap está pronta. O motor de trilhas, módulos, tópicos e pré-requisitos será ativado na Fase 5."
            action={
              <Link
                href="/roadmap"
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                <span>Ver planejamento do Roadmap</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            }
          />
        ) : (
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
                        {item.title}
                      </p>
                      <Badge
                        variant={
                          item.status === "completed"
                            ? "success"
                            : item.status === "in_progress"
                              ? "accent"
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
                        {item.status === "completed" ? "Concluído · 100%" : meta.label}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
