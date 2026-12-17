"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FlaskConical,
  History,
  Lock,
  Play,
  Search,
  ShieldCheck,
  Target,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  DIFFICULTY_META,
  TopicStatusBadge,
} from "@/features/roadmaps/components/status-badge";
import {
  SUBMISSION_STATUS_META,
  type AssessmentsHubViewModel,
  type HubActivityItem,
  type HubAssessmentItem,
} from "@/features/assessments/domain/types";

interface AssessmentsHubWorkspaceProps {
  hub: AssessmentsHubViewModel;
}

type KindFilter = "all" | "assessments" | "activities";
type StatusFilter =
  "all" | "available" | "in_progress" | "approved" | "pending_or_failed" | "locked";

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function matchesAssessmentStatus(
  item: HubAssessmentItem,
  filter: StatusFilter,
): boolean {
  if (filter === "all") return true;
  if (filter === "locked") return item.topicStatus === "locked";
  if (filter === "approved") return item.passed;
  if (filter === "in_progress") return item.inProgressAttemptId !== null;
  if (filter === "available") {
    return (
      item.topicStatus !== "locked" && !item.passed && item.inProgressAttemptId === null
    );
  }
  return item.topicStatus !== "locked" && !item.passed;
}

function matchesActivityStatus(item: HubActivityItem, filter: StatusFilter): boolean {
  if (filter === "all") return true;
  if (filter === "locked") return item.topicStatus === "locked";
  if (filter === "approved") return item.approved;
  if (filter === "in_progress") {
    return (
      item.latestSubmission?.status === "submitted" ||
      item.latestSubmission?.status === "under_review"
    );
  }
  if (filter === "available") {
    return item.topicStatus !== "locked" && !item.approved;
  }
  return (
    item.topicStatus !== "locked" &&
    (!item.approved || item.latestSubmission?.status === "revision_requested")
  );
}

export function AssessmentsHubWorkspace({ hub }: AssessmentsHubWorkspaceProps) {
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");

  const normalizedQuery = query.trim().toLowerCase();

  const inProgressAssessments = useMemo(
    () => hub.assessments.filter((a) => a.inProgressAttemptId !== null),
    [hub.assessments],
  );

  const filteredAssessments = useMemo(() => {
    if (kindFilter === "activities") return [];
    return hub.assessments.filter((item) => {
      if (stageFilter !== "all" && item.moduleCode !== stageFilter) return false;
      if (!matchesAssessmentStatus(item, statusFilter)) return false;
      if (!normalizedQuery) return true;
      return (
        item.assessment.title.toLowerCase().includes(normalizedQuery) ||
        item.assessment.description.toLowerCase().includes(normalizedQuery) ||
        item.topicCode.toLowerCase().includes(normalizedQuery) ||
        item.topicTitle.toLowerCase().includes(normalizedQuery) ||
        item.moduleCode.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [hub.assessments, kindFilter, stageFilter, statusFilter, normalizedQuery]);

  const filteredActivities = useMemo(() => {
    if (kindFilter === "assessments") return [];
    return hub.activities.filter((item) => {
      if (stageFilter !== "all" && item.moduleCode !== stageFilter) return false;
      if (!matchesActivityStatus(item, statusFilter)) return false;
      if (!normalizedQuery) return true;
      return (
        item.activity.title.toLowerCase().includes(normalizedQuery) ||
        item.activity.description.toLowerCase().includes(normalizedQuery) ||
        item.topicCode.toLowerCase().includes(normalizedQuery) ||
        item.topicTitle.toLowerCase().includes(normalizedQuery) ||
        item.moduleCode.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [hub.activities, kindFilter, stageFilter, statusFilter, normalizedQuery]);

  const topicsWithCriteriaOrContent = useMemo(
    () =>
      hub.topicProgressOverview.filter(
        (t) =>
          t.requireActivity ||
          t.requireAssessment ||
          t.publishedActivitiesCount > 0 ||
          t.publishedAssessmentsCount > 0,
      ),
    [hub.topicProgressOverview],
  );

  const roadmapQuery = `?roadmap=${encodeURIComponent(hub.roadmapSlug)}`;

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Central */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Avaliações e Laboratórios Práticos
            </h1>
            <Badge variant="accent">Correção no Servidor</Badge>
            <Badge variant="success">
              {hub.kpis.publishedAssessments} prova(s) · {hub.kpis.publishedActivities}{" "}
              lab(s)
            </Badge>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
            Comprovação prática e teórica integrada ao Motor de Roadmaps (
            {hub.roadmapTitle}). Correção estritamente no servidor, histórico imutável
            de tentativas e evidências protegidas em Storage privado.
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

      {/* KPIs Reais */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Avaliações Aprovadas
            </span>
            <ClipboardCheck
              aria-hidden="true"
              className="h-4 w-4 text-[var(--accent-cyan)]"
            />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {hub.kpis.passedAssessments}
            <span className="text-sm font-normal text-[var(--text-muted)]">
              /{hub.kpis.publishedAssessments}
            </span>
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {hub.kpis.inProgressAttempts > 0
              ? `${hub.kpis.inProgressAttempts} tentativa(s) em andamento`
              : "Nota mínima padrão: 70%"}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Laboratórios Aprovados
            </span>
            <FlaskConical
              aria-hidden="true"
              className="h-4 w-4 text-[var(--status-success)]"
            />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {hub.kpis.approvedActivities}
            <span className="text-sm font-normal text-[var(--text-muted)]">
              /{hub.kpis.publishedActivities}
            </span>
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Execução externa com evidências privadas
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Taxa de Aprovação
            </span>
            <ShieldCheck
              aria-hidden="true"
              className="h-4 w-4 text-[var(--accent-cyan)]"
            />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {hub.kpis.passRatePercent !== null ? `${hub.kpis.passRatePercent}%` : "—"}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {hub.kpis.totalSubmittedAttempts > 0
              ? `Base: ${hub.kpis.totalSubmittedAttempts} tentativa(s) finalizada(s)`
              : "Nenhuma tentativa finalizada ainda"}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Aguardando Avaliação
            </span>
            <Target
              aria-hidden="true"
              className="h-4 w-4 text-[var(--status-warning)]"
            />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {hub.kpis.awaitingAssessmentTopics}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Tópicos com teoria e lab prontos para prova
          </p>
        </Card>
      </div>

      {/* Destaque de avaliações em andamento */}
      {inProgressAssessments.length > 0 ? (
        <Card className="border-[var(--border-accent)] bg-[var(--bg-surface-active)]/50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                Avaliação em andamento
              </p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {inProgressAssessments[0]!.topicCode} —{" "}
                {inProgressAssessments[0]!.assessment.title}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {inProgressAssessments[0]!.inProgressAnsweredCount} de{" "}
                {inProgressAssessments[0]!.questionsCount} questões respondidas até o
                momento.
              </p>
            </div>
            <Link
              href={`/avaliacoes/provas/${encodeURIComponent(inProgressAssessments[0]!.assessment.slug)}${roadmapQuery}`}
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              <Play aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Retomar avaliação</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      ) : null}

      {/* Barra de Filtros por Tipo, Etapa, Situação e Pesquisa */}
      <Card className="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Filtrar por tipo de atividade"
              className="flex flex-wrap gap-1.5"
            >
              {(
                [
                  {
                    value: "all",
                    label: `Tudo (${hub.assessments.length + hub.activities.length})`,
                  },
                  {
                    value: "assessments",
                    label: `Avaliações (${hub.assessments.length})`,
                  },
                  {
                    value: "activities",
                    label: `Laboratórios (${hub.activities.length})`,
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={kindFilter === opt.value}
                  onClick={() => setKindFilter(opt.value)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    kindFilter === opt.value
                      ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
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
                placeholder="Pesquisar prova, lab ou código..."
                aria-label="Pesquisar prova, laboratório ou tópico"
                className="py-1.5 pl-9 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Filtrar por situação"
              className="flex flex-wrap gap-1.5"
            >
              {(
                [
                  { value: "all", label: "Todas situações" },
                  { value: "available", label: "Disponíveis" },
                  { value: "in_progress", label: "Em andamento" },
                  { value: "approved", label: "Aprovados" },
                  { value: "pending_or_failed", label: "Pendentes" },
                  { value: "locked", label: "Bloqueados" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={statusFilter === opt.value}
                  onClick={() => setStatusFilter(opt.value)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    statusFilter === opt.value
                      ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="stage-filter"
                className="text-[11px] font-medium text-[var(--text-muted)]"
              >
                Etapa:
              </label>
              <select
                id="stage-filter"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-xs text-[var(--text-primary)] focus:border-[var(--accent-cyan)] focus:outline-none"
              >
                <option value="all">Todas as etapas</option>
                {hub.stages.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.code} — {st.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Catálogo Principal: Avaliações + Laboratórios */}
      {filteredAssessments.length === 0 && filteredActivities.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={<ClipboardCheck aria-hidden="true" className="h-5 w-5" />}
              title="Nenhuma avaliação ou laboratório encontrado"
              description="Altere os filtros selecionados ou aguarde a publicação editorial dos demais tópicos da trilha."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            {/* Avaliações Teóricas */}
            {filteredAssessments.length > 0 ? (
              <section aria-label="Avaliações teóricas" className="space-y-3">
                <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                  <ClipboardCheck aria-hidden="true" className="h-4 w-4" />
                  <span>Avaliações Teóricas ({filteredAssessments.length})</span>
                </h2>

                <div className="space-y-3">
                  {filteredAssessments.map((item) => {
                    const isLocked = item.topicStatus === "locked";
                    const href = `/avaliacoes/provas/${encodeURIComponent(item.assessment.slug)}${roadmapQuery}`;

                    const ctaLabel = isLocked
                      ? "Ver detalhes"
                      : item.inProgressAttemptId
                        ? "Retomar avaliação"
                        : item.passed
                          ? "Ver resultado"
                          : item.attemptsCount > 0
                            ? "Revisar / Nova tentativa"
                            : "Iniciar avaliação";

                    return (
                      <Card
                        key={item.assessment.id}
                        className={`p-4 sm:p-5 ${
                          isLocked
                            ? "border-[var(--border-subtle)] opacity-90"
                            : item.passed
                              ? "border-[var(--status-success)]/40"
                              : "border-[var(--border-accent)]/70"
                        }`}
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="accent" className="font-mono">
                                {item.moduleCode} · {item.topicCode}
                              </Badge>
                              <TopicStatusBadge status={item.topicStatus} compact />
                              {item.passed ? (
                                <Badge variant="success">
                                  Aprovado · Melhor: {item.bestScorePercent}%
                                </Badge>
                              ) : item.inProgressAttemptId ? (
                                <Badge variant="warning">Tentativa em andamento</Badge>
                              ) : item.latestAttempt ? (
                                <Badge variant="danger">
                                  Última nota: {item.latestAttempt.score_percent}%
                                </Badge>
                              ) : null}
                              {item.assessment.is_mandatory ? (
                                <Badge variant="default">Obrigatória</Badge>
                              ) : null}
                            </div>

                            <h3 className="text-base font-semibold text-[var(--text-primary)]">
                              {item.assessment.title}
                            </h3>

                            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                              {item.assessment.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
                              <span>
                                {item.questionsCount} questões ({item.maxPoints} pts)
                              </span>
                              <span>·</span>
                              <span>
                                Mínimo: {item.assessment.passing_score_percent}%
                              </span>
                              {item.assessment.estimated_minutes ? (
                                <>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock aria-hidden="true" className="h-3 w-3" />~
                                    {item.assessment.estimated_minutes} min
                                  </span>
                                </>
                              ) : null}
                              <span>·</span>
                              <span>{item.attemptsCount} tentativa(s)</span>
                              {isLocked && item.pendingPrerequisiteCodes.length > 0 ? (
                                <>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-1 font-mono text-[var(--text-secondary)]">
                                    <Lock aria-hidden="true" className="h-3 w-3" />
                                    Requer: {item.pendingPrerequisiteCodes.join(", ")}
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center justify-end">
                            <Link
                              href={href}
                              className={buttonClasses({
                                variant:
                                  isLocked || item.passed ? "secondary" : "primary",
                                size: "sm",
                              })}
                            >
                              <span>{ctaLabel}</span>
                              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Laboratórios Práticos */}
            {filteredActivities.length > 0 ? (
              <section aria-label="Laboratórios práticos" className="space-y-3">
                <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--status-success)]">
                  <FlaskConical aria-hidden="true" className="h-4 w-4" />
                  <span>
                    Laboratórios e Atividades Práticas ({filteredActivities.length})
                  </span>
                </h2>

                <div className="space-y-3">
                  {filteredActivities.map((item) => {
                    const isLocked = item.topicStatus === "locked";
                    const diffMeta = DIFFICULTY_META[item.activity.difficulty];
                    const latestMeta = item.latestSubmission
                      ? SUBMISSION_STATUS_META[item.latestSubmission.status]
                      : null;
                    const href = `/avaliacoes/laboratorios/${encodeURIComponent(item.activity.slug)}${roadmapQuery}`;

                    return (
                      <Card
                        key={item.activity.id}
                        className={`p-4 sm:p-5 ${
                          isLocked
                            ? "border-[var(--border-subtle)] opacity-90"
                            : item.approved
                              ? "border-[var(--status-success)]/40"
                              : "border-[var(--border-subtle)] hover:border-[var(--border-accent)]"
                        }`}
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="accent" className="font-mono">
                                {item.moduleCode} · {item.topicCode}
                              </Badge>
                              <TopicStatusBadge status={item.topicStatus} compact />
                              <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
                              {latestMeta ? (
                                <Badge variant={latestMeta.variant}>
                                  {latestMeta.label}
                                </Badge>
                              ) : null}
                              {item.activity.is_mandatory ? (
                                <Badge variant="default">Obrigatório</Badge>
                              ) : null}
                            </div>

                            <h3 className="text-base font-semibold text-[var(--text-primary)]">
                              {item.activity.title}
                            </h3>

                            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                              {item.activity.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
                              {item.activity.estimated_minutes ? (
                                <span className="inline-flex items-center gap-1">
                                  <Clock aria-hidden="true" className="h-3 w-3" />~
                                  {item.activity.estimated_minutes} min
                                </span>
                              ) : null}
                              <span>·</span>
                              <span>
                                {item.activity.procedure_steps.length} etapas guiadas
                              </span>
                              <span>·</span>
                              <span>{item.submissionsCount} entrega(s)</span>
                              {isLocked && item.pendingPrerequisiteCodes.length > 0 ? (
                                <>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-1 font-mono text-[var(--text-secondary)]">
                                    <Lock aria-hidden="true" className="h-3 w-3" />
                                    Requer: {item.pendingPrerequisiteCodes.join(", ")}
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center justify-end">
                            <Link
                              href={href}
                              className={buttonClasses({
                                variant:
                                  isLocked || item.approved ? "secondary" : "primary",
                                size: "sm",
                              })}
                            >
                              <span>
                                {isLocked
                                  ? "Ver roteiro"
                                  : item.approved
                                    ? "Ver entrega"
                                    : item.submissionsCount > 0
                                      ? "Revisar entrega"
                                      : "Abrir laboratório"}
                              </span>
                              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Progresso dos Critérios por Tópico com Avaliação/Lab ativos */}
            <Card className="overflow-hidden">
              <CardHeader className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/65 py-3.5">
                <div>
                  <CardTitle className="text-sm">
                    Progresso dos Critérios de Conclusão por Tópico
                  </CardTitle>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Tópicos com critérios práticos e avaliativos ativos no Roadmap
                    Principal ({topicsWithCriteriaOrContent.length} configurados ·
                    demais{" "}
                    {Math.max(
                      0,
                      hub.topicProgressOverview.length -
                        topicsWithCriteriaOrContent.length,
                    )}{" "}
                    aguardando publicação editorial de provas e labs).
                  </p>
                </div>
              </CardHeader>

              <CardContent className="divide-y divide-[var(--border-subtle)] p-0">
                {topicsWithCriteriaOrContent.map((row) => (
                  <div
                    key={row.topicId}
                    className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[var(--accent-cyan)]">
                          {row.topicCode}
                        </span>
                        <Link
                          href={`/estudos/${encodeURIComponent(row.topicSlug)}${roadmapQuery}`}
                          className="text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-cyan)]"
                        >
                          {row.topicTitle}
                        </Link>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1 ${row.theoryCompleted ? "text-[var(--status-success)]" : "text-[var(--text-muted)]"}`}
                        >
                          <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
                          Teoria: {row.theoryCompleted ? "Concluída" : "Pendente"}
                        </span>
                        <span className="text-[var(--text-muted)]">·</span>
                        <span
                          className={`inline-flex items-center gap-1 ${row.activityCompleted ? "text-[var(--status-success)]" : "text-[var(--text-muted)]"}`}
                        >
                          <FlaskConical aria-hidden="true" className="h-3 w-3" />
                          Lab: {row.activityCompleted ? "Aprovado" : "Pendente"}
                        </span>
                        <span className="text-[var(--text-muted)]">·</span>
                        <span
                          className={`inline-flex items-center gap-1 ${row.assessmentPassed ? "text-[var(--status-success)]" : "text-[var(--text-muted)]"}`}
                        >
                          <ClipboardCheck aria-hidden="true" className="h-3 w-3" />
                          Prova: {row.assessmentPassed ? "Aprovado" : "Pendente"}
                        </span>
                      </div>
                    </div>
                    <TopicStatusBadge status={row.status} compact />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Coluna direita: Histórico recente de tentativas e entregas */}
          <aside
            aria-label="Histórico recente de avaliações e entregas"
            className="space-y-4"
          >
            <Card>
              <CardHeader className="border-b border-[var(--border-subtle)] pb-3">
                <CardTitle className="flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                  <History
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <span>Histórico Recente</span>
                </CardTitle>
              </CardHeader>

              <CardContent className="pt-4">
                {hub.recentHistory.length === 0 ? (
                  <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                    Nenhuma tentativa de avaliação ou entrega de laboratório registrada
                    ainda. Inicie pelo tópico disponível no Roadmap para acompanhar aqui
                    todo o seu histórico verificável.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {hub.recentHistory.map((entry) => (
                      <li key={entry.id}>
                        <Link
                          href={`${entry.href}${roadmapQuery}`}
                          className="block rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 transition-colors hover:border-[var(--border-accent)]"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-mono text-[11px] font-semibold text-[var(--accent-cyan)]">
                              {entry.topicCode}
                            </span>
                            <Badge variant={entry.statusVariant}>
                              {entry.statusLabel}
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-xs font-medium text-[var(--text-primary)]">
                            {entry.title}
                          </p>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                            <span>{entry.detail}</span>
                            <span>{formatShortDate(entry.timestamp)}</span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
