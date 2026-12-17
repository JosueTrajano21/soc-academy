"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Flag,
  GitFork,
  ListTree,
  Network,
  Settings2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { RoadmapViewModel } from "@/features/roadmaps/domain/types";
import type { TopicLessonProgressSummary } from "@/features/study/domain/types";
import { GraphRoadmapView } from "./graph-roadmap-view";
import { GuidedRoadmapView } from "./guided-roadmap-view";
import { RoadmapManagementPanel } from "./roadmap-management-panel";
import { ROADMAP_STATUS_META } from "./status-badge";
import { TopicDetailPanel } from "./topic-detail-panel";

type WorkspaceMode = "guided" | "graph" | "manage";

interface RoadmapWorkspaceProps {
  viewModel: RoadmapViewModel;
  initialTopicSlug?: string;
  initialView?: WorkspaceMode;
  publishedTopicIds?: readonly string[];
  lessonProgressByTopicId?: Record<string, TopicLessonProgressSummary>;
}

function computeInitialFocusModuleIds(
  viewModel: RoadmapViewModel,
  initialTopicId: string | null,
): Set<string> {
  const expanded = new Set<string>();

  if (initialTopicId) {
    const initialTopic = viewModel.topicsById[initialTopicId];
    if (initialTopic) expanded.add(initialTopic.topic.module_id);
  }

  const nextRec = viewModel.summary.nextRecommendedTopics[0];
  if (nextRec) {
    expanded.add(nextRec.topic.module_id);
  }

  for (const modVm of viewModel.modules) {
    if (modVm.status === "in_progress") {
      expanded.add(modVm.module.id);
    }
  }

  if (expanded.size === 0 && viewModel.modules[0]) {
    expanded.add(viewModel.modules[0].module.id);
  }

  return expanded;
}

export function RoadmapWorkspace({
  viewModel,
  initialTopicSlug,
  initialView = "guided",
  publishedTopicIds = [],
  lessonProgressByTopicId = {},
}: RoadmapWorkspaceProps) {
  const publishedSet = useMemo(() => new Set(publishedTopicIds), [publishedTopicIds]);
  const router = useRouter();
  const [mode, setMode] = useState<WorkspaceMode>(initialView);

  const initialTopicId = (() => {
    if (initialTopicSlug) {
      const matched = Object.values(viewModel.topicsById).find(
        (t) => t.topic.slug === initialTopicSlug || t.topic.id === initialTopicSlug,
      );
      if (matched) return matched.topic.id;
    }
    return viewModel.summary.nextRecommendedTopics[0]?.topic.id ?? null;
  })();

  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(initialTopicId);
  const [expandedModuleIds, setExpandedModuleIds] = useState<Set<string>>(() =>
    computeInitialFocusModuleIds(viewModel, initialTopicId),
  );
  const [focusedModuleId, setFocusedModuleId] = useState<string | null>(() => {
    if (initialTopicId && viewModel.topicsById[initialTopicId]) {
      return viewModel.topicsById[initialTopicId]!.topic.module_id;
    }
    return (
      viewModel.summary.nextRecommendedTopics[0]?.topic.module_id ??
      viewModel.modules[0]?.module.id ??
      null
    );
  });

  const resolvedSelectedTopic =
    (selectedTopicId && viewModel.topicsById[selectedTopicId]) ||
    viewModel.summary.nextRecommendedTopics[0] ||
    null;

  const roadmapStatusMeta = ROADMAP_STATUS_META[viewModel.roadmap.status];
  const nextStep = viewModel.summary.nextRecommendedTopics[0] ?? null;
  const nextStepHasPublished = nextStep ? publishedSet.has(nextStep.topic.id) : false;

  const handleSelectTopic = useCallback(
    (topicId: string) => {
      setSelectedTopicId(topicId);
      const target = viewModel.topicsById[topicId];
      if (target) {
        setFocusedModuleId(target.topic.module_id);
        setExpandedModuleIds((prev) => {
          if (prev.has(target.topic.module_id)) return prev;
          const next = new Set(prev);
          next.add(target.topic.module_id);
          return next;
        });
      }
    },
    [viewModel.topicsById],
  );

  const handleFocusModule = useCallback(
    (moduleId: string) => {
      setFocusedModuleId(moduleId);
      const modVm = viewModel.modules.find((m) => m.module.id === moduleId);
      if (!modVm) return;
      const currentSelectedInModule =
        selectedTopicId !== null &&
        modVm.topics.some((t) => t.topic.id === selectedTopicId);
      if (!currentSelectedInModule && modVm.topics.length > 0) {
        const preferred =
          modVm.topics.find(
            (t) => t.status === "in_progress" || t.status === "available",
          ) ?? modVm.topics[0]!;
        setSelectedTopicId(preferred.topic.id);
      }
    },
    [viewModel.modules, selectedTopicId],
  );

  const handleToggleModule = useCallback((moduleId: string) => {
    setExpandedModuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }
      return next;
    });
  }, []);

  const handleExpandAllModules = useCallback(() => {
    setExpandedModuleIds(new Set(viewModel.modules.map((m) => m.module.id)));
  }, [viewModel.modules]);

  const handleCollapseToFocusModules = useCallback(() => {
    setExpandedModuleIds(computeInitialFocusModuleIds(viewModel, selectedTopicId));
  }, [viewModel, selectedTopicId]);

  const handleMutated = () => {
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {/* Cabeçalho do Roadmap ativo */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {viewModel.roadmap.is_primary ? (
                <Badge variant="accent">Roadmap Principal</Badge>
              ) : null}
              <Badge variant={roadmapStatusMeta.variant}>
                {roadmapStatusMeta.label}
              </Badge>
              <Badge variant="default">
                {viewModel.summary.totalModules} etapas ·{" "}
                {viewModel.summary.totalTopics} tópicos ativos
              </Badge>
            </div>

            <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              {viewModel.roadmap.title}
            </h1>

            {viewModel.roadmap.description ? (
              <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {viewModel.roadmap.description}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-3 sm:w-64">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[var(--text-secondary)]">
                  Progresso geral
                </span>
                <span className="font-mono text-xl font-bold text-[var(--text-primary)]">
                  {viewModel.summary.progressPercent}%
                </span>
              </div>
              <ProgressBar
                value={viewModel.summary.progressPercent}
                label="Progresso geral do roadmap"
                className="mt-2"
              />
              <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                {viewModel.summary.completedTopics} de {viewModel.summary.totalTopics}{" "}
                tópicos concluídos
              </p>
            </div>

            <Link
              href="/trilhas"
              className={buttonClasses({
                variant: "secondary",
                size: "sm",
                className: "justify-between",
              })}
            >
              <span className="inline-flex items-center gap-1.5">
                <GitFork aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Ver todas as trilhas</span>
              </span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Métricas de estado do roadmap */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-5">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2">
            <p className="text-[11px] text-[var(--text-muted)]">Disponíveis</p>
            <p className="text-lg font-semibold text-[var(--accent-cyan)]">
              {viewModel.summary.availableTopics}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2">
            <p className="text-[11px] text-[var(--text-muted)]">Em andamento</p>
            <p className="text-lg font-semibold text-[var(--accent-primary)]">
              {viewModel.summary.inProgressTopics}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2">
            <p className="text-[11px] text-[var(--text-muted)]">Aguard. avaliação</p>
            <p className="text-lg font-semibold text-[var(--status-warning)]">
              {viewModel.summary.awaitingAssessmentTopics}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2">
            <p className="text-[11px] text-[var(--text-muted)]">Concluídos</p>
            <p className="text-lg font-semibold text-[var(--status-success)]">
              {viewModel.summary.completedTopics}
            </p>
          </div>
          <div className="col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 sm:col-span-1">
            <p className="text-[11px] text-[var(--text-muted)]">Bloqueados</p>
            <p className="text-lg font-semibold text-[var(--text-secondary)]">
              {viewModel.summary.lockedTopics}
            </p>
          </div>
        </div>
      </Card>

      {/* Próximo passo recomendado (ponto de entrada único e claro) */}
      {nextStep ? (
        <Card className="border-[var(--border-accent)] bg-[var(--bg-surface-active)]/70">
          <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
              >
                <Flag className="h-4 w-4" />
              </span>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                    Comece por aqui · Próximo passo recomendado
                  </p>
                  <Badge variant="default" className="font-mono">
                    {nextStep.moduleCode} · {nextStep.topic.code}
                  </Badge>
                </div>
                <p className="text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                  {nextStep.topic.title}
                </p>
                {nextStep.topic.objective ? (
                  <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {nextStep.topic.objective}
                  </p>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    {nextStep.moduleCode} — {nextStep.moduleTitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {nextStepHasPublished ? (
                <Link
                  href={`/estudos/${encodeURIComponent(nextStep.topic.slug)}?roadmap=${encodeURIComponent(viewModel.roadmap.slug)}`}
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Estudar agora</span>
                </Link>
              ) : null}

              <Button
                size="sm"
                variant={nextStepHasPublished ? "secondary" : "primary"}
                onClick={() => {
                  handleSelectTopic(nextStep.topic.id);
                  if (mode === "manage") setMode("guided");
                }}
              >
                <span>Abrir tópico recomendado</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Abas de visualização sincronizada + gerenciamento separado */}
      <div
        role="tablist"
        aria-label="Modos de visualização do roadmap"
        className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "guided"}
          onClick={() => setMode("guided")}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
            mode === "guided"
              ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          }`}
        >
          <ListTree aria-hidden="true" className="h-4 w-4" />
          <span>Visualização Guiada</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "graph"}
          onClick={() => setMode("graph")}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
            mode === "graph"
              ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Network aria-hidden="true" className="h-4 w-4" />
          <span>Mapa e Dependências</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "manage"}
          onClick={() => setMode("manage")}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors sm:ml-auto ${
            mode === "manage"
              ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Settings2 aria-hidden="true" className="h-4 w-4" />
          <span>Gerenciar Estrutura</span>
        </button>
      </div>

      {/* Conteúdo principal */}
      {mode === "manage" ? (
        <RoadmapManagementPanel viewModel={viewModel} onMutated={handleMutated} />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="min-w-0">
            {mode === "guided" ? (
              <GuidedRoadmapView
                viewModel={viewModel}
                selectedTopicId={resolvedSelectedTopic?.topic.id ?? null}
                recommendedTopicId={nextStep?.topic.id ?? null}
                expandedModuleIds={expandedModuleIds}
                onToggleModule={handleToggleModule}
                onExpandAllModules={handleExpandAllModules}
                onCollapseToFocusModules={handleCollapseToFocusModules}
                onSelectTopic={handleSelectTopic}
                publishedTopicIds={publishedTopicIds}
                lessonProgressByTopicId={lessonProgressByTopicId}
              />
            ) : (
              <GraphRoadmapView
                viewModel={viewModel}
                selectedTopicId={resolvedSelectedTopic?.topic.id ?? null}
                focusedModuleId={focusedModuleId}
                onFocusModule={handleFocusModule}
                onSelectTopic={handleSelectTopic}
                publishedTopicIds={publishedTopicIds}
              />
            )}
          </div>

          <aside
            aria-label="Detalhes do tópico selecionado"
            className="min-w-0 xl:sticky xl:top-20"
          >
            {resolvedSelectedTopic ? (
              <TopicDetailPanel
                key={resolvedSelectedTopic.topic.id}
                roadmapId={viewModel.roadmap.id}
                roadmapSlug={viewModel.roadmap.slug}
                topicVm={resolvedSelectedTopic}
                hasPublishedContent={publishedSet.has(resolvedSelectedTopic.topic.id)}
                lessonProgress={lessonProgressByTopicId[resolvedSelectedTopic.topic.id]}
                onSelectTopic={handleSelectTopic}
                onMutated={handleMutated}
              />
            ) : (
              <Card className="p-5 text-xs text-[var(--text-muted)]">
                Selecione um tópico para inspecionar objetivo, critérios de conclusão e
                pré-requisitos.
              </Card>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
