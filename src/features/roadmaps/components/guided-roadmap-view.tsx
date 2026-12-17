"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  ChevronsDownUp,
  ChevronsUpDown,
  Lock,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress-bar";
import { deriveStageDependencyGraph } from "@/features/roadmaps/domain/dag";
import type { RoadmapViewModel, TopicStatus } from "@/features/roadmaps/domain/types";
import type { TopicLessonProgressSummary } from "@/features/study/domain/types";
import {
  DIFFICULTY_META,
  formatEstimatedDuration,
  MODULE_STATUS_META,
  TOPIC_STATUS_META,
  TopicStatusBadge,
} from "./status-badge";

interface GuidedRoadmapViewProps {
  viewModel: RoadmapViewModel;
  selectedTopicId: string | null;
  recommendedTopicId: string | null;
  expandedModuleIds: ReadonlySet<string>;
  onToggleModule: (moduleId: string) => void;
  onExpandAllModules: () => void;
  onCollapseToFocusModules: () => void;
  onSelectTopic: (topicId: string) => void;
  publishedTopicIds?: readonly string[];
  lessonProgressByTopicId?: Record<string, TopicLessonProgressSummary>;
}

type StatusFilter = "all" | TopicStatus;

const FILTER_OPTIONS: readonly { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "available", label: "Disponíveis" },
  { value: "in_progress", label: "Em andamento" },
  { value: "awaiting_assessment", label: "Aguardando avaliação" },
  { value: "completed", label: "Concluídos" },
  { value: "locked", label: "Bloqueados" },
];

export function GuidedRoadmapView({
  viewModel,
  selectedTopicId,
  recommendedTopicId,
  expandedModuleIds,
  onToggleModule,
  onExpandAllModules,
  onCollapseToFocusModules,
  onSelectTopic,
  publishedTopicIds = [],
  lessonProgressByTopicId = {},
}: GuidedRoadmapViewProps) {
  const publishedSet = useMemo(() => new Set(publishedTopicIds), [publishedTopicIds]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFiltering = statusFilter !== "all" || normalizedQuery.length > 0;

  const moduleCodeById = useMemo(
    () => new Map(viewModel.modules.map((m) => [m.module.id, m.module.code])),
    [viewModel.modules],
  );

  const stageGraph = useMemo(
    () =>
      deriveStageDependencyGraph(
        viewModel.modules.map((m) => m.module),
        Object.values(viewModel.topicsById).map((t) => t.topic),
        viewModel.dependencies,
      ),
    [viewModel.modules, viewModel.topicsById, viewModel.dependencies],
  );

  const filteredModules = useMemo(() => {
    return viewModel.modules
      .map((modVm, index) => {
        const topics = modVm.topics.filter((topicVm) => {
          const matchesStatus =
            statusFilter === "all" || topicVm.status === statusFilter;
          if (!matchesStatus) return false;
          if (!normalizedQuery) return true;
          return (
            topicVm.topic.code.toLowerCase().includes(normalizedQuery) ||
            topicVm.topic.title.toLowerCase().includes(normalizedQuery) ||
            topicVm.topic.objective.toLowerCase().includes(normalizedQuery) ||
            topicVm.topic.description.toLowerCase().includes(normalizedQuery) ||
            modVm.module.code.toLowerCase().includes(normalizedQuery) ||
            modVm.module.title.toLowerCase().includes(normalizedQuery)
          );
        });

        return { modVm, topics, stageIndex: index + 1 };
      })
      .filter(({ topics }) => topics.length > 0 || !isFiltering);
  }, [viewModel.modules, statusFilter, normalizedQuery, isFiltering]);

  const allExpanded =
    viewModel.modules.length > 0 &&
    viewModel.modules.every((m) => expandedModuleIds.has(m.module.id));

  if (viewModel.modules.length === 0) {
    return (
      <Card>
        <CardContent className="py-10">
          <EmptyState
            icon={<Sparkles aria-hidden="true" className="h-5 w-5" />}
            title="Nenhum módulo ativo neste roadmap"
            description="Este roadmap ainda não possui etapas ou tópicos cadastrados. Utilize a aba Gerenciar Estrutura para construir a trilha."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Barra de filtros, busca e controle de revelação progressiva */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filtrar tópicos por estado"
            className="flex flex-wrap gap-1.5"
          >
            {FILTER_OPTIONS.map((option) => {
              const active = statusFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(option.value)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
            <div className="relative w-full sm:w-64">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar etapa ou tópico..."
                aria-label="Filtrar etapa ou tópico"
                className="py-1.5 pl-9 text-xs"
              />
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={allExpanded ? onCollapseToFocusModules : onExpandAllModules}
              className="shrink-0"
            >
              {allExpanded ? (
                <>
                  <ChevronsDownUp aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Focar etapa atual</span>
                </>
              ) : (
                <>
                  <ChevronsUpDown aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Expandir todas</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>

      {/* Espinha dorsal progressiva de etapas */}
      {filteredModules.length === 0 ? (
        <Card>
          <CardContent className="py-8">
            <EmptyState
              icon={<Search aria-hidden="true" className="h-5 w-5" />}
              title="Nenhum tópico encontrado para os filtros aplicados"
              description="Limpe a pesquisa ou altere o filtro de estado para visualizar as etapas do roadmap."
            />
          </CardContent>
        </Card>
      ) : (
        <div
          aria-label="Espinha dorsal progressiva das etapas do roadmap"
          className="space-y-4"
        >
          {filteredModules.map(({ modVm, topics, stageIndex }, visibleIdx) => {
            const isExpanded = isFiltering || expandedModuleIds.has(modVm.module.id);
            const moduleStatus = MODULE_STATUS_META[modVm.status];
            const isLast = visibleIdx === filteredModules.length - 1;
            const hasRecommendedTopic =
              recommendedTopicId !== null &&
              modVm.topics.some((t) => t.topic.id === recommendedTopicId);
            const macroPrereqCodes = (
              stageGraph.macroPrereqsByModuleId.get(modVm.module.id) ?? []
            )
              .map((id) => moduleCodeById.get(id))
              .filter((code): code is string => Boolean(code));

            const markerClasses =
              modVm.status === "completed"
                ? "border-[var(--status-success)] bg-[var(--status-success)] text-[#070c16]"
                : hasRecommendedTopic || modVm.status === "in_progress"
                  ? "border-[var(--accent-cyan)] bg-[var(--accent-primary)] text-white"
                  : modVm.status === "available"
                    ? "border-[var(--accent-cyan)] bg-[var(--bg-surface-elevated)] text-[var(--accent-cyan)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)]";

            return (
              <div key={modVm.module.id} className="relative flex gap-3 sm:gap-4">
                {/* Coluna da espinha vertical */}
                <div className="relative flex flex-col items-center pt-5">
                  <div
                    aria-hidden="true"
                    className={`z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 font-mono text-xs font-bold transition-colors ${markerClasses}`}
                  >
                    {modVm.status === "completed" ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      stageIndex
                    )}
                  </div>
                  {!isLast ? (
                    <div
                      aria-hidden="true"
                      className="mt-2 min-h-[24px] w-0.5 flex-1 rounded-full bg-[var(--border-strong)]/80"
                    />
                  ) : null}
                </div>

                {/* Card progressivo da Etapa */}
                <Card
                  className={`min-w-0 flex-1 overflow-hidden transition-colors ${
                    hasRecommendedTopic
                      ? "border-[var(--border-accent)]"
                      : "border-[var(--border-subtle)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleModule(modVm.module.id)}
                    aria-expanded={isExpanded}
                    className="flex w-full flex-col gap-3 bg-[var(--bg-surface)] p-4 text-left transition-colors hover:bg-[var(--bg-surface-elevated)]/70 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="accent" className="font-mono">
                          {modVm.module.code}
                        </Badge>
                        {hasRecommendedTopic ? (
                          <Badge variant="warning">Foco atual</Badge>
                        ) : null}
                        <Badge variant={moduleStatus.variant}>
                          {moduleStatus.label}
                        </Badge>
                        <span className="text-xs text-[var(--text-muted)]">
                          {macroPrereqCodes.length > 0
                            ? `Depende de: ${macroPrereqCodes.join(" + ")}`
                            : "Sem pré-requisitos"}
                        </span>
                      </div>

                      <h2 className="text-base font-semibold leading-snug text-[var(--text-primary)] sm:text-lg">
                        {modVm.module.title}
                      </h2>

                      {modVm.module.description ? (
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                          {modVm.module.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2">
                      <div className="w-40 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--text-muted)]">
                            {modVm.completedTopics}/{modVm.totalActiveTopics} tópicos
                          </span>
                          <span className="font-mono font-semibold text-[var(--text-primary)]">
                            {modVm.progressPercent}%
                          </span>
                        </div>
                        <ProgressBar
                          value={modVm.progressPercent}
                          label={`Progresso da etapa ${modVm.module.code}`}
                        />
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-cyan)]">
                        {isExpanded ? (
                          <>
                            <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>Recolher</span>
                          </>
                        ) : (
                          <>
                            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>Explorar {modVm.totalActiveTopics} tópicos</span>
                          </>
                        )}
                      </span>
                    </div>
                  </button>

                  {isExpanded ? (
                    <div className="space-y-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-4 sm:p-5">
                      {modVm.module.practical_focus ? (
                        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                          <span className="font-medium text-[var(--text-secondary)]">
                            Foco prático da etapa:
                          </span>{" "}
                          {modVm.module.practical_focus}
                        </p>
                      ) : null}

                      {topics.length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)]">
                          Nenhum tópico ativo nesta etapa.
                        </p>
                      ) : (
                        <ol
                          aria-label={`Sequência ordenada de tópicos da etapa ${modVm.module.code}`}
                          className="flex flex-col gap-2.5"
                        >
                          {topics.map((topicVm, topicIndex) => {
                            const isSelected = selectedTopicId === topicVm.topic.id;
                            const isRecommended =
                              recommendedTopicId === topicVm.topic.id;
                            const hasPublished = publishedSet.has(topicVm.topic.id);
                            const lessonProg =
                              lessonProgressByTopicId[topicVm.topic.id];
                            const statusMeta = TOPIC_STATUS_META[topicVm.status];
                            const diffMeta = DIFFICULTY_META[topicVm.topic.difficulty];

                            const rowStateClasses = isSelected
                              ? "border-[var(--accent-cyan)] bg-[var(--bg-surface-active)] ring-1 ring-[var(--accent-cyan)]/25"
                              : isRecommended
                                ? "border-[var(--border-accent)] bg-[var(--bg-surface-active)]/75 hover:border-[var(--accent-cyan)]"
                                : topicVm.status === "completed"
                                  ? "border-[var(--status-success)]/40 bg-[var(--bg-surface-elevated)] hover:border-[var(--status-success)]/70"
                                  : topicVm.status === "locked"
                                    ? "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/70 opacity-85 hover:border-[var(--border-strong)] hover:opacity-100"
                                    : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] hover:border-[var(--border-accent)]";

                            const stepNumber = String(topicIndex + 1).padStart(2, "0");

                            return (
                              <li key={topicVm.topic.id}>
                                <button
                                  type="button"
                                  onClick={() => onSelectTopic(topicVm.topic.id)}
                                  aria-current={isSelected ? "true" : undefined}
                                  className={`group flex w-full flex-col gap-3 rounded-xl border p-3.5 text-left transition-all sm:flex-row sm:items-center sm:justify-between sm:p-4 ${rowStateClasses}`}
                                >
                                  <div className="flex min-w-0 flex-1 items-start gap-3">
                                    <span
                                      aria-hidden="true"
                                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-[11px] font-semibold ${
                                        topicVm.status === "completed"
                                          ? "border-[var(--status-success)]/40 bg-[var(--status-success-soft)] text-[var(--status-success)]"
                                          : isRecommended
                                            ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                                      }`}
                                    >
                                      {topicVm.status === "completed" ? (
                                        <Check className="h-3.5 w-3.5" />
                                      ) : (
                                        stepNumber
                                      )}
                                    </span>

                                    <div className="min-w-0 flex-1 space-y-1.5">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span
                                          aria-hidden="true"
                                          className="h-2 w-2 rounded-full"
                                          style={{
                                            backgroundColor: statusMeta.dotColor,
                                          }}
                                        />
                                        <span className="font-mono text-xs font-bold text-[var(--accent-cyan)]">
                                          {topicVm.topic.code}
                                        </span>
                                        {isRecommended ? (
                                          <Badge
                                            variant="accent"
                                            className="inline-flex items-center gap-1"
                                          >
                                            <Star
                                              aria-hidden="true"
                                              className="h-3 w-3"
                                            />
                                            <span>Próximo passo</span>
                                          </Badge>
                                        ) : null}
                                        {lessonProg && lessonProg.totalLessons > 0 ? (
                                          <Badge
                                            variant="success"
                                            className="inline-flex items-center gap-1 font-mono"
                                          >
                                            <BookOpen
                                              aria-hidden="true"
                                              className="h-3 w-3"
                                            />
                                            <span>
                                              {lessonProg.completedLessons}/
                                              {lessonProg.totalLessons} lições
                                            </span>
                                          </Badge>
                                        ) : hasPublished ? (
                                          <Badge
                                            variant="success"
                                            className="inline-flex items-center gap-1"
                                          >
                                            <BookOpen
                                              aria-hidden="true"
                                              className="h-3 w-3"
                                            />
                                            <span>Conteúdo</span>
                                          </Badge>
                                        ) : null}
                                      </div>

                                      <p className="text-sm font-semibold leading-snug text-[var(--text-primary)]">
                                        {topicVm.topic.title}
                                      </p>

                                      {topicVm.topic.objective ? (
                                        <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                                          {topicVm.topic.objective}
                                        </p>
                                      ) : null}

                                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-[var(--text-muted)]">
                                        <span>{diffMeta.label}</span>
                                        <span>·</span>
                                        <span className="inline-flex items-center gap-1">
                                          <Clock
                                            aria-hidden="true"
                                            className="h-3 w-3"
                                          />
                                          {formatEstimatedDuration(
                                            topicVm.topic.estimated_minutes,
                                          )}
                                        </span>
                                        <span>·</span>
                                        {topicVm.status === "locked" &&
                                        topicVm.pendingPrerequisites.length > 0 ? (
                                          <span className="inline-flex items-center gap-1 font-mono text-[var(--text-secondary)]">
                                            <Lock
                                              aria-hidden="true"
                                              className="h-3 w-3"
                                            />
                                            <span>
                                              Requer:{" "}
                                              {topicVm.pendingPrerequisites
                                                .map((p) => p.code)
                                                .join(", ")}
                                            </span>
                                          </span>
                                        ) : topicVm.prerequisites.length > 0 ? (
                                          <span className="font-mono">
                                            Pré-req.:{" "}
                                            {topicVm.prerequisites
                                              .map((p) => p.code)
                                              .join(", ")}
                                          </span>
                                        ) : (
                                          <span className="text-[var(--accent-cyan)]">
                                            Tópico inicial
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                                    <TopicStatusBadge status={topicVm.status} compact />
                                    {lessonProg && lessonProg.totalLessons > 0 ? (
                                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                        {lessonProg.progressPercent}% das lições
                                      </span>
                                    ) : null}
                                  </div>
                                </button>
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </div>
                  ) : null}
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
