"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Clock, Lock, Search, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { RoadmapViewModel, TopicStatus } from "@/features/roadmaps/domain/types";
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
  onSelectTopic: (topicId: string) => void;
  publishedTopicIds?: readonly string[];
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
  onSelectTopic,
  publishedTopicIds = [],
}: GuidedRoadmapViewProps) {
  const publishedSet = useMemo(() => new Set(publishedTopicIds), [publishedTopicIds]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsedModuleIds, setCollapsedModuleIds] = useState<Set<string>>(
    () => new Set(),
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredModules = useMemo(() => {
    return viewModel.modules
      .map((modVm) => {
        const topics = modVm.topics.filter((topicVm) => {
          const matchesStatus =
            statusFilter === "all" || topicVm.status === statusFilter;
          if (!matchesStatus) return false;
          if (!normalizedQuery) return true;
          return (
            topicVm.topic.code.toLowerCase().includes(normalizedQuery) ||
            topicVm.topic.title.toLowerCase().includes(normalizedQuery) ||
            topicVm.topic.description.toLowerCase().includes(normalizedQuery) ||
            modVm.module.code.toLowerCase().includes(normalizedQuery) ||
            modVm.module.title.toLowerCase().includes(normalizedQuery)
          );
        });

        return { modVm, topics };
      })
      .filter(
        ({ topics }) =>
          topics.length > 0 || (statusFilter === "all" && !normalizedQuery),
      );
  }, [viewModel.modules, statusFilter, normalizedQuery]);

  const toggleModuleCollapse = (moduleId: string) => {
    setCollapsedModuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }
      return next;
    });
  };

  if (viewModel.modules.length === 0) {
    return (
      <Card>
        <CardContent className="py-10">
          <EmptyState
            icon={<Sparkles aria-hidden="true" className="h-5 w-5" />}
            title="Nenhum módulo ativo neste roadmap"
            description="Este roadmap ainda não possui módulos ou tópicos cadastrados. Utilize a aba Gerenciar Estrutura para construir a trilha."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Barra de filtro e busca */}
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

          <div className="relative w-full lg:max-w-xs">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrar módulo ou tópico..."
              aria-label="Filtrar módulo ou tópico"
              className="py-1.5 pl-9 text-xs"
            />
          </div>
        </div>
      </Card>

      {/* Lista de módulos e tópicos */}
      {filteredModules.length === 0 ? (
        <Card>
          <CardContent className="py-8">
            <EmptyState
              icon={<Search aria-hidden="true" className="h-5 w-5" />}
              title="Nenhum tópico encontrado para os filtros aplicados"
              description="Limpe a pesquisa ou altere o filtro de estado para visualizar os tópicos do roadmap."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredModules.map(({ modVm, topics }) => {
            const collapsed = collapsedModuleIds.has(modVm.module.id);
            const moduleStatus = MODULE_STATUS_META[modVm.status];

            return (
              <Card key={modVm.module.id} className="overflow-hidden">
                <CardHeader className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 py-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleModuleCollapse(modVm.module.id)}
                        aria-expanded={!collapsed}
                        className="inline-flex items-center gap-2 text-left"
                      >
                        {collapsed ? (
                          <ChevronRight
                            aria-hidden="true"
                            className="h-4 w-4 text-[var(--text-muted)]"
                          />
                        ) : (
                          <ChevronDown
                            aria-hidden="true"
                            className="h-4 w-4 text-[var(--text-muted)]"
                          />
                        )}
                        <Badge variant="accent" className="font-mono">
                          {modVm.module.code}
                        </Badge>
                        <CardTitle className="text-sm sm:text-base">
                          {modVm.module.title}
                        </CardTitle>
                      </button>

                      <Badge variant={moduleStatus.variant}>{moduleStatus.label}</Badge>
                    </div>

                    {modVm.module.description ? (
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {modVm.module.description}
                      </p>
                    ) : null}

                    {modVm.module.practical_focus ? (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        <span className="font-medium text-[var(--text-secondary)]">
                          Foco prático:
                        </span>{" "}
                        {modVm.module.practical_focus}
                      </p>
                    ) : null}
                  </div>

                  <div className="w-full shrink-0 space-y-1 sm:w-44">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-muted)]">
                        {modVm.completedTopics}/{modVm.totalActiveTopics} tópicos
                      </span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {modVm.progressPercent}%
                      </span>
                    </div>
                    <ProgressBar
                      value={modVm.progressPercent}
                      label={`Progresso do módulo ${modVm.module.code}`}
                    />
                  </div>
                </CardHeader>

                {!collapsed ? (
                  <CardContent className="divide-y divide-[var(--border-subtle)] p-0">
                    {topics.length === 0 ? (
                      <p className="px-5 py-4 text-xs text-[var(--text-muted)]">
                        Nenhum tópico ativo neste módulo.
                      </p>
                    ) : (
                      topics.map((topicVm) => {
                        const isSelected = selectedTopicId === topicVm.topic.id;
                        const statusMeta = TOPIC_STATUS_META[topicVm.status];
                        const diffMeta = DIFFICULTY_META[topicVm.topic.difficulty];

                        return (
                          <button
                            key={topicVm.topic.id}
                            type="button"
                            onClick={() => onSelectTopic(topicVm.topic.id)}
                            aria-current={isSelected ? "true" : undefined}
                            className={`flex w-full flex-col gap-2 px-5 py-3.5 text-left transition-colors sm:flex-row sm:items-center sm:justify-between ${
                              isSelected
                                ? "bg-[var(--bg-surface-active)]"
                                : "hover:bg-[var(--bg-surface-hover)]/60"
                            }`}
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: statusMeta.dotColor }}
                                />
                                <span className="font-mono text-xs font-semibold text-[var(--accent-cyan)]">
                                  {topicVm.topic.code}
                                </span>
                                <span className="text-sm font-medium text-[var(--text-primary)]">
                                  {topicVm.topic.title}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-4 text-[11px] text-[var(--text-muted)]">
                                <span>{diffMeta.label}</span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock aria-hidden="true" className="h-3 w-3" />
                                  {formatEstimatedDuration(
                                    topicVm.topic.estimated_minutes,
                                  )}
                                </span>

                                {topicVm.status === "locked" &&
                                topicVm.pendingPrerequisites.length > 0 ? (
                                  <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                                    <Lock aria-hidden="true" className="h-3 w-3" />
                                    <span>
                                      Requer:{" "}
                                      {topicVm.pendingPrerequisites
                                        .map((p) => p.code)
                                        .join(", ")}
                                    </span>
                                  </span>
                                ) : topicVm.prerequisites.length > 0 ? (
                                  <span>
                                    Pré-requisitos:{" "}
                                    {topicVm.prerequisites
                                      .map((p) => p.code)
                                      .join(", ")}
                                  </span>
                                ) : (
                                  <span>Tópico inicial</span>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2 pl-4 sm:pl-0">
                              {publishedSet.has(topicVm.topic.id) ? (
                                <Badge variant="accent">Conteúdo</Badge>
                              ) : null}
                              <TopicStatusBadge status={topicVm.status} compact />
                            </div>
                          </button>
                        );
                      })
                    )}
                  </CardContent>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
