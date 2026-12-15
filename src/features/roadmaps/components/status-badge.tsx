import { CheckCircle2, CircleDot, ClipboardCheck, Lock, Play } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import type {
  ModuleComputedStatus,
  RoadmapStatus,
  TopicDifficulty,
  TopicStatus,
} from "@/features/roadmaps/domain/types";

export const TOPIC_STATUS_META: Record<
  TopicStatus,
  {
    label: string;
    shortLabel: string;
    description: string;
    variant: BadgeVariant;
    icon: typeof Lock;
    borderColor: string;
    bgColor: string;
    textColor: string;
    dotColor: string;
  }
> = {
  locked: {
    label: "Bloqueado",
    shortLabel: "Bloqueado",
    description: "Pré-requisitos pendentes",
    variant: "muted",
    icon: Lock,
    borderColor: "var(--border-subtle)",
    bgColor: "var(--bg-surface)",
    textColor: "var(--text-muted)",
    dotColor: "var(--status-locked)",
  },
  available: {
    label: "Disponível",
    shortLabel: "Disponível",
    description: "Pronto para iniciar estudo",
    variant: "default",
    icon: CircleDot,
    borderColor: "var(--border-strong)",
    bgColor: "var(--bg-surface-elevated)",
    textColor: "var(--text-primary)",
    dotColor: "var(--accent-cyan)",
  },
  in_progress: {
    label: "Em andamento",
    shortLabel: "Em andamento",
    description: "Estudo iniciado",
    variant: "accent",
    icon: Play,
    borderColor: "var(--accent-primary)",
    bgColor: "var(--bg-surface-active)",
    textColor: "var(--accent-cyan)",
    dotColor: "var(--accent-primary)",
  },
  awaiting_assessment: {
    label: "Aguardando avaliação",
    shortLabel: "Aguard. avaliação",
    description: "Aguarda aprovação na avaliação obrigatória",
    variant: "warning",
    icon: ClipboardCheck,
    borderColor: "var(--status-warning)",
    bgColor: "var(--status-warning-soft)",
    textColor: "var(--status-warning)",
    dotColor: "var(--status-warning)",
  },
  completed: {
    label: "Concluído",
    shortLabel: "Concluído",
    description: "Todos os critérios obrigatórios satisfeitos",
    variant: "success",
    icon: CheckCircle2,
    borderColor: "var(--status-success)",
    bgColor: "var(--status-success-soft)",
    textColor: "var(--status-success)",
    dotColor: "var(--status-success)",
  },
};

export const DIFFICULTY_META: Record<
  TopicDifficulty,
  { label: string; variant: BadgeVariant }
> = {
  beginner: { label: "Fundamento", variant: "default" },
  intermediate: { label: "Intermediário", variant: "accent" },
  advanced: { label: "Avançado", variant: "warning" },
};

export const ROADMAP_STATUS_META: Record<
  RoadmapStatus,
  { label: string; variant: BadgeVariant }
> = {
  active: { label: "Ativo", variant: "success" },
  planned: { label: "Planejado", variant: "accent" },
  archived: { label: "Arquivado", variant: "muted" },
};

export const MODULE_STATUS_META: Record<
  ModuleComputedStatus,
  { label: string; variant: BadgeVariant }
> = {
  completed: { label: "Concluído", variant: "success" },
  in_progress: { label: "Em andamento", variant: "accent" },
  available: { label: "Disponível", variant: "default" },
  locked: { label: "Bloqueado", variant: "muted" },
};

export function TopicStatusBadge({
  status,
  compact = false,
}: {
  status: TopicStatus;
  compact?: boolean;
}) {
  const meta = TOPIC_STATUS_META[status];
  const Icon = meta.icon;

  return (
    <Badge variant={meta.variant}>
      <Icon aria-hidden="true" className="h-3 w-3 shrink-0" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </Badge>
  );
}

export function formatEstimatedDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours}h` : `${hours}h ${rem}min`;
}
