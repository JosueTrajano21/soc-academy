"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Lock,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress-bar";
import {
  DIFFICULTY_META,
  formatEstimatedDuration,
  TopicStatusBadge,
} from "@/features/roadmaps/components/status-badge";
import type {
  RoadmapViewModel,
  TopicViewModel,
} from "@/features/roadmaps/domain/types";
import type {
  TopicContentSummary,
  TopicLessonProgressSummary,
} from "@/features/study/domain/types";

interface CoursesCatalogWorkspaceProps {
  roadmap: RoadmapViewModel;
  contentByTopicId: Record<string, TopicContentSummary>;
  lessonProgressByTopicId?: Record<string, TopicLessonProgressSummary>;
}

type StudentStateFilter =
  "all" | "available" | "in_progress" | "completed" | "unavailable";

function matchesStudentStateFilter(
  topicVm: TopicViewModel,
  filter: StudentStateFilter,
): boolean {
  if (filter === "all") return true;
  if (filter === "available") return topicVm.status === "available";
  if (filter === "in_progress") {
    return topicVm.status === "in_progress" || topicVm.status === "awaiting_assessment";
  }
  if (filter === "completed") return topicVm.status === "completed";
  return topicVm.status === "locked";
}

export function CoursesCatalogWorkspace({
  roadmap,
  contentByTopicId,
  lessonProgressByTopicId = {},
}: CoursesCatalogWorkspaceProps) {
  const [stateFilter, setStateFilter] = useState<StudentStateFilter>("all");
  const [publishedOnly, setPublishedOnly] = useState(false);
  const [query, setQuery] = useState("");

  const allTopics = useMemo(
    () => roadmap.modules.flatMap((m) => m.topics),
    [roadmap.modules],
  );

  const counts = useMemo(() => {
    let published = 0;
    let available = 0;
    let inProgress = 0;
    let completed = 0;
    let unavailable = 0;

    for (const t of allTopics) {
      const hasPublished =
        Boolean(contentByTopicId[t.topic.id]?.isPublished) ||
        (lessonProgressByTopicId[t.topic.id]?.totalLessons ?? 0) > 0;
      if (hasPublished) published += 1;

      if (t.status === "available") available += 1;
      else if (t.status === "in_progress" || t.status === "awaiting_assessment")
        inProgress += 1;
      else if (t.status === "completed") completed += 1;
      else unavailable += 1;
    }

    return {
      all: allTopics.length,
      published,
      available,
      inProgress,
      completed,
      unavailable,
    };
  }, [allTopics, contentByTopicId, lessonProgressByTopicId]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredModules = useMemo(() => {
    return roadmap.modules
      .map((modVm, modIndex) => {
        const topics = modVm.topics.filter((t) => {
          if (!matchesStudentStateFilter(t, stateFilter)) return false;

          const hasPublished =
            Boolean(contentByTopicId[t.topic.id]?.isPublished) ||
            (lessonProgressByTopicId[t.topic.id]?.totalLessons ?? 0) > 0;
          if (publishedOnly && !hasPublished) return false;

          if (!normalizedQuery) return true;
          return (
            t.topic.code.toLowerCase().includes(normalizedQuery) ||
            t.topic.title.toLowerCase().includes(normalizedQuery) ||
            t.topic.description.toLowerCase().includes(normalizedQuery) ||
            t.topic.objective.toLowerCase().includes(normalizedQuery) ||
            modVm.module.code.toLowerCase().includes(normalizedQuery) ||
            modVm.module.title.toLowerCase().includes(normalizedQuery)
          );
        });
        return { modVm, topics, stageIndex: modIndex + 1 };
      })
      .filter(({ topics }) => topics.length > 0);
  }, [
    roadmap.modules,
    contentByTopicId,
    lessonProgressByTopicId,
    stateFilter,
    publishedOnly,
    normalizedQuery,
  ]);

  const filterButtons: readonly {
    value: StudentStateFilter;
    label: string;
    count: number;
  }[] = [
    { value: "all", label: "Todos", count: counts.all },
    { value: "available", label: "Disponíveis", count: counts.available },
    { value: "in_progress", label: "Em andamento", count: counts.inProgress },
    { value: "completed", label: "Concluídos", count: counts.completed },
    {
      value: "unavailable",
      label: "Indisponíveis / Bloqueados",
      count: counts.unavailable,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Cabeçalho objetivo */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Cursos e Conteúdos de Estudo
            </h1>
            <Badge variant="success">
              {counts.published} de {counts.all} publicados
            </Badge>
            <Badge variant="accent">{counts.available} disponível(is) agora</Badge>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
            Catálogo ordenado em sequência pedagógica por etapa do Roadmap Principal (
            {roadmap.roadmap.title}). A disponibilidade de cada curso respeita os
            pré-requisitos reais do seu progresso.
          </p>
        </div>

        <Link
          href="/roadmap"
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          <span>Abrir Roadmap</span>
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Barra de filtros reais de estado do estudante + filtro editorial + pesquisa */}
      <Card className="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Filtrar cursos por estado de progresso"
              className="flex flex-wrap gap-1.5"
            >
              {filterButtons.map((opt) => {
                const active = stateFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStateFilter(opt.value)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {opt.label} ({opt.count})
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
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Pesquisar curso, código ou etapa..."
                aria-label="Pesquisar curso, código ou etapa"
                className="py-1.5 pl-9 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={publishedOnly}
                onChange={(e) => setPublishedOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--border-strong)] bg-[var(--bg-canvas)] accent-[var(--accent-primary)]"
              />
              <span>
                Exibir apenas cursos com conteúdo publicado ({counts.published})
              </span>
            </label>

            {stateFilter !== "all" || publishedOnly || normalizedQuery ? (
              <button
                type="button"
                onClick={() => {
                  setStateFilter("all");
                  setPublishedOnly(false);
                  setQuery("");
                }}
                className="font-medium text-[var(--accent-cyan)] hover:text-[var(--accent-primary)]"
              >
                Limpar filtros
              </button>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Lista vertical ordenada agrupada por Etapa (E01–E07) */}
      {filteredModules.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={<GraduationCap aria-hidden="true" className="h-5 w-5" />}
              title="Nenhum curso corresponde aos filtros aplicados"
              description="Altere o filtro de estado ou limpe a busca para visualizar os cursos da trilha."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredModules.map(({ modVm, topics, stageIndex }) => (
            <Card key={modVm.module.id} className="overflow-hidden">
              <CardHeader className="flex flex-col gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/65 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border-accent)] bg-[var(--accent-primary-soft)] font-mono text-[11px] font-bold text-[var(--accent-cyan)]">
                    {stageIndex}
                  </span>
                  <Badge variant="accent" className="font-mono">
                    {modVm.module.code}
                  </Badge>
                  <CardTitle className="text-sm sm:text-base">
                    {modVm.module.title}
                  </CardTitle>
                </div>
                <span className="text-xs text-[var(--text-muted)]">
                  {topics.length} curso(s) · {modVm.completedTopics}/
                  {modVm.totalActiveTopics} concluídos
                </span>
              </CardHeader>

              <CardContent className="p-0">
                <ol
                  aria-label={`Cursos ordenados da etapa ${modVm.module.code}`}
                  className="divide-y divide-[var(--border-subtle)]"
                >
                  {topics.map((topicVm, idx) => {
                    const contentSummary = contentByTopicId[topicVm.topic.id];
                    const lessonProg = lessonProgressByTopicId[topicVm.topic.id];
                    const hasLessons = Boolean(
                      lessonProg && lessonProg.totalLessons > 0,
                    );
                    const isPub = Boolean(contentSummary?.isPublished) || hasLessons;
                    const diffMeta = DIFFICULTY_META[topicVm.topic.difficulty];
                    const isLocked = topicVm.status === "locked";
                    const isCompleted = topicVm.status === "completed";
                    const isInProgress =
                      topicVm.status === "in_progress" ||
                      topicVm.status === "awaiting_assessment";

                    const estimatedMinutes = hasLessons
                      ? lessonProg!.totalEstimatedMinutes
                      : (contentSummary?.estimated_read_minutes ??
                        topicVm.topic.estimated_minutes);

                    const ctaLabel = !isPub
                      ? "Ver escopo"
                      : isLocked
                        ? "Ver sumário"
                        : isCompleted
                          ? "Revisar"
                          : isInProgress ||
                              (lessonProg && lessonProg.completedLessons > 0)
                            ? "Continuar"
                            : "Iniciar curso";

                    const ctaVariant =
                      isPub && !isLocked && !isCompleted ? "primary" : "secondary";

                    return (
                      <li
                        key={topicVm.topic.id}
                        className={`flex flex-col gap-3.5 px-4 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                          isLocked
                            ? "bg-[var(--bg-surface)]/65 hover:bg-[var(--bg-surface-elevated)]/40"
                            : "hover:bg-[var(--bg-surface-elevated)]/55"
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-[11px] font-semibold ${
                              isCompleted
                                ? "border-[var(--status-success)]/40 bg-[var(--status-success-soft)] text-[var(--status-success)]"
                                : isLocked
                                  ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]"
                                  : "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : isLocked ? (
                              <Lock className="h-3.5 w-3.5" />
                            ) : (
                              String(idx + 1).padStart(2, "0")
                            )}
                          </span>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[var(--accent-cyan)]">
                                {topicVm.topic.code}
                              </span>
                              <Link
                                href={`/estudos/${encodeURIComponent(topicVm.topic.slug)}`}
                                className="text-sm font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--accent-cyan)]"
                              >
                                {topicVm.topic.title}
                              </Link>
                            </div>

                            {contentSummary?.summary || topicVm.topic.objective ? (
                              <p className="line-clamp-2 max-w-3xl text-xs leading-relaxed text-[var(--text-secondary)]">
                                {contentSummary?.summary || topicVm.topic.objective}
                              </p>
                            ) : null}

                            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-[var(--text-muted)]">
                              <TopicStatusBadge status={topicVm.status} compact />

                              {hasLessons ? (
                                <Badge
                                  variant="success"
                                  className="inline-flex items-center gap-1 font-mono"
                                >
                                  <BookOpen aria-hidden="true" className="h-3 w-3" />
                                  <span>
                                    {lessonProg!.completedLessons}/
                                    {lessonProg!.totalLessons} lições
                                  </span>
                                </Badge>
                              ) : isPub ? (
                                <Badge variant="success">Publicado</Badge>
                              ) : (
                                <Badge variant="muted">Em preparação</Badge>
                              )}

                              <span>{diffMeta.label}</span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock aria-hidden="true" className="h-3 w-3" />
                                <span>
                                  {hasLessons
                                    ? `~${estimatedMinutes} min`
                                    : formatEstimatedDuration(estimatedMinutes)}
                                </span>
                              </span>

                              {isLocked && topicVm.pendingPrerequisites.length > 0 ? (
                                <>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-1 font-mono text-[var(--text-secondary)]">
                                    <Lock aria-hidden="true" className="h-3 w-3" />
                                    <span>
                                      Requer:{" "}
                                      {topicVm.pendingPrerequisites
                                        .map((p) => p.code)
                                        .join(", ")}
                                    </span>
                                  </span>
                                </>
                              ) : null}
                            </div>

                            {hasLessons && !isLocked ? (
                              <div className="max-w-xs pt-1">
                                <ProgressBar
                                  value={lessonProg!.progressPercent}
                                  label={`Progresso nas lições de ${topicVm.topic.code}`}
                                />
                              </div>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-end">
                          <Link
                            href={`/estudos/${encodeURIComponent(topicVm.topic.slug)}`}
                            className={buttonClasses({
                              variant: ctaVariant,
                              size: "sm",
                            })}
                          >
                            <span>{ctaLabel}</span>
                            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
