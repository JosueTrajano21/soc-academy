"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Flag, GitFork, ListTree, Network, Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { RoadmapViewModel } from "@/features/roadmaps/domain/types";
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
}

export function RoadmapWorkspace({
  viewModel,
  initialTopicSlug,
  initialView = "guided",
  publishedTopicIds = [],
}: RoadmapWorkspaceProps) {
  const publishedSet = new Set(publishedTopicIds);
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

  const resolvedSelectedTopic =
    (selectedTopicId && viewModel.topicsById[selectedTopicId]) ||
    viewModel.summary.nextRecommendedTopics[0] ||
    null;

  const roadmapStatusMeta = ROADMAP_STATUS_META[viewModel.roadmap.status];
  const nextStep = viewModel.summary.nextRecommendedTopics[0] ?? null;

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
                {viewModel.summary.totalModules} módulos ·{" "}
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
                <span className="text-xl font-bold text-[var(--text-primary)]">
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

      {/* Próximo passo recomendado */}
      {nextStep ? (
        <Card className="border-[var(--border-accent)] bg-[var(--bg-surface)]">
          <CardContent className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
              >
                <Flag className="h-4 w-4" />
              </span>
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-[var(--accent-cyan)]">
                  Próximo passo recomendado pela sequência curricular
                </p>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  <span className="mr-1.5 font-mono text-[var(--accent-cyan)]">
                    {nextStep.topic.code}
                  </span>
                  {nextStep.topic.title}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {nextStep.moduleCode} — {nextStep.moduleTitle}
                </p>
              </div>
            </div>

            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setSelectedTopicId(nextStep.topic.id);
                if (mode === "manage") setMode("guided");
              }}
            >
              <span>Abrir detalhes</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Button>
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
          <span>Visualização Gráfica (DAG)</span>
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
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0">
            {mode === "guided" ? (
              <GuidedRoadmapView
                viewModel={viewModel}
                selectedTopicId={resolvedSelectedTopic?.topic.id ?? null}
                onSelectTopic={setSelectedTopicId}
                publishedTopicIds={publishedTopicIds}
              />
            ) : (
              <GraphRoadmapView
                viewModel={viewModel}
                selectedTopicId={resolvedSelectedTopic?.topic.id ?? null}
                onSelectTopic={setSelectedTopicId}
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
                onSelectTopic={setSelectedTopicId}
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
