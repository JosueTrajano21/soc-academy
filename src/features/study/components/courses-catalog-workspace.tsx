"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, BookOpen, Clock, GraduationCap, Search } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import {
  DIFFICULTY_META,
  formatEstimatedDuration,
  TopicStatusBadge,
} from "@/features/roadmaps/components/status-badge";
import type { RoadmapViewModel } from "@/features/roadmaps/domain/types";
import type { TopicContentSummary } from "@/features/study/domain/types";

interface CoursesCatalogWorkspaceProps {
  roadmap: RoadmapViewModel;
  contentByTopicId: Record<string, TopicContentSummary>;
}

type AvailabilityFilter = "all" | "published" | "upcoming";

export function CoursesCatalogWorkspace({
  roadmap,
  contentByTopicId,
}: CoursesCatalogWorkspaceProps) {
  const [filter, setFilter] = useState<AvailabilityFilter>("all");
  const [query, setQuery] = useState("");

  const publishedTopics = useMemo(
    () =>
      roadmap.modules.flatMap((m) =>
        m.topics.filter((t) => contentByTopicId[t.topic.id]?.isPublished),
      ),
    [roadmap.modules, contentByTopicId],
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filteredModules = useMemo(() => {
    return roadmap.modules
      .map((modVm) => {
        const topics = modVm.topics.filter((t) => {
          const isPub = Boolean(contentByTopicId[t.topic.id]?.isPublished);
          if (filter === "published" && !isPub) return false;
          if (filter === "upcoming" && isPub) return false;
          if (!normalizedQuery) return true;
          return (
            t.topic.code.toLowerCase().includes(normalizedQuery) ||
            t.topic.title.toLowerCase().includes(normalizedQuery) ||
            t.topic.description.toLowerCase().includes(normalizedQuery) ||
            modVm.module.code.toLowerCase().includes(normalizedQuery) ||
            modVm.module.title.toLowerCase().includes(normalizedQuery)
          );
        });
        return { modVm, topics };
      })
      .filter(({ topics }) => topics.length > 0);
  }, [roadmap.modules, contentByTopicId, filter, normalizedQuery]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Cursos e Conteúdos de Estudo
            </h1>
            <Badge variant="success">
              {publishedTopics.length} de {roadmap.summary.totalTopics} publicado(s)
            </Badge>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
            Páginas de estudo estruturadas e conectadas diretamente ao Roadmap Principal
            ({roadmap.roadmap.title}).{" "}
            {publishedTopics.length === 1 && publishedTopics[0] ? (
              <>
                A produção editorial inicia pelo tópico piloto{" "}
                <strong className="font-mono text-[var(--text-primary)]">
                  {publishedTopics[0].topic.code}
                </strong>{" "}
                para validação qualitativa antes da escala dos demais tópicos.
              </>
            ) : (
              "Explore os conteúdos publicados e acompanhe os tópicos previstos no currículo oficial."
            )}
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

      {/* Destaque de conteúdos publicados prontos para estudo */}
      {publishedTopics.length > 0 ? (
        <section
          aria-label="Conteúdos publicados prontos para estudo"
          className="space-y-3"
        >
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
            Disponível para Estudo Agora ({publishedTopics.length})
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {publishedTopics.map((topicVm) => {
              const summary = contentByTopicId[topicVm.topic.id]!;
              return (
                <Card
                  key={topicVm.topic.id}
                  className="border-[var(--border-accent)] bg-[var(--bg-surface)]"
                >
                  <CardHeader>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="accent" className="font-mono">
                          {topicVm.moduleCode} · {topicVm.topic.code}
                        </Badge>
                        <Badge variant="success">Publicado · v{summary.version}</Badge>
                        <TopicStatusBadge status={topicVm.status} compact />
                      </div>
                      <CardTitle className="text-base">{topicVm.topic.title}</CardTitle>
                      <CardDescription className="leading-relaxed">
                        {summary.summary || topicVm.topic.objective}
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-0">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                      {summary.estimated_read_minutes ? (
                        <span className="inline-flex items-center gap-1">
                          <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>~{summary.estimated_read_minutes} min leitura</span>
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1">
                        <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>
                          Carga:{" "}
                          {formatEstimatedDuration(topicVm.topic.estimated_minutes)}
                        </span>
                      </span>
                    </div>

                    <Link
                      href={`/estudos/${encodeURIComponent(topicVm.topic.slug)}`}
                      className={buttonClasses({ variant: "primary", size: "sm" })}
                    >
                      <span>Estudar tópico</span>
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Filtros do catálogo completo */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div
            role="group"
            aria-label="Filtrar disponibilidade"
            className="flex flex-wrap gap-1.5"
          >
            {(
              [
                { value: "all", label: `Todos (${roadmap.summary.totalTopics})` },
                { value: "published", label: `Publicados (${publishedTopics.length})` },
                {
                  value: "upcoming",
                  label: `Em preparação (${roadmap.summary.totalTopics - publishedTopics.length})`,
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={filter === opt.value}
                onClick={() => setFilter(opt.value)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === opt.value
                    ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:max-w-xs">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar tópico ou módulo..."
              aria-label="Pesquisar tópico ou módulo"
              className="py-1.5 pl-9 text-xs"
            />
          </div>
        </div>
      </Card>

      {/* Catálogo por módulo */}
      {filteredModules.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={<GraduationCap aria-hidden="true" className="h-5 w-5" />}
              title="Nenhum tópico corresponde aos filtros aplicados"
              description="Limpe a busca ou altere o filtro de disponibilidade editorial."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredModules.map(({ modVm, topics }) => (
            <Card key={modVm.module.id} className="overflow-hidden">
              <CardHeader className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 py-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent" className="font-mono">
                    {modVm.module.code}
                  </Badge>
                  <CardTitle className="text-sm">{modVm.module.title}</CardTitle>
                </div>
                <span className="text-xs text-[var(--text-muted)]">
                  {topics.length} tópico(s)
                </span>
              </CardHeader>
              <CardContent className="divide-y divide-[var(--border-subtle)] p-0">
                {topics.map((topicVm) => {
                  const contentSummary = contentByTopicId[topicVm.topic.id];
                  const isPub = Boolean(contentSummary?.isPublished);
                  const diffMeta = DIFFICULTY_META[topicVm.topic.difficulty];

                  return (
                    <div
                      key={topicVm.topic.id}
                      className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[var(--accent-cyan)]">
                            {topicVm.topic.code}
                          </span>
                          <span className="text-sm font-medium text-[var(--text-primary)]">
                            {topicVm.topic.title}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                          <span>{diffMeta.label}</span>
                          <span>·</span>
                          <span>
                            {formatEstimatedDuration(topicVm.topic.estimated_minutes)}
                          </span>
                          {isPub ? (
                            <Badge variant="success">Publicado</Badge>
                          ) : (
                            <Badge variant="muted">Em preparação</Badge>
                          )}
                          <TopicStatusBadge status={topicVm.status} compact />
                        </div>
                      </div>

                      <Link
                        href={`/estudos/${encodeURIComponent(topicVm.topic.slug)}`}
                        className={buttonClasses({
                          variant: isPub ? "primary" : "secondary",
                          size: "sm",
                        })}
                      >
                        <span>{isPub ? "Estudar" : "Ver tópico"}</span>
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
