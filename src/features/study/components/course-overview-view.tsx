"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FlaskConical,
  GraduationCap,
  Library,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Target,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import {
  DIFFICULTY_META,
  formatEstimatedDuration,
  TopicStatusBadge,
} from "@/features/roadmaps/components/status-badge";
import { describeLessonCompletionState } from "@/features/study/domain/lessons";
import {
  MATERIAL_TYPE_LABELS,
  RELATION_ROLE_LABELS,
  type TopicStudyViewModel,
} from "@/features/study/domain/types";

interface CourseOverviewViewProps {
  study: TopicStudyViewModel;
  isPending: boolean;
  onToggleTheory: (completed: boolean) => void;
}

export function CourseOverviewView({
  study,
  isPending,
  onToggleTheory,
}: CourseOverviewViewProps) {
  const {
    topicVm,
    content,
    lessons,
    lessonProgress,
    practiceAndAssessments,
    linkedResources,
  } = study;
  const publishedActivities = practiceAndAssessments?.activities ?? [];
  const publishedAssessments = practiceAndAssessments?.assessments ?? [];
  const { topic, status, criteria, prerequisites, pendingPrerequisites, dependents } =
    topicVm;
  const diffMeta = DIFFICULTY_META[topic.difficulty];
  const isLocked = status === "locked";

  const roadmapQuery = `?roadmap=${encodeURIComponent(study.roadmapSlug)}`;
  const targetLessonSlug =
    lessonProgress.nextPendingLessonSlug ?? lessonProgress.firstLessonSlug;
  const targetLessonIndex = targetLessonSlug
    ? lessons.findIndex((l) => l.slug === targetLessonSlug) + 1
    : 1;

  const primaryCtaHref = targetLessonSlug
    ? `/estudos/${encodeURIComponent(topic.slug)}/${encodeURIComponent(targetLessonSlug)}${roadmapQuery}`
    : `/estudos/${encodeURIComponent(topic.slug)}`;

  const primaryCtaLabel = isLocked
    ? "Visualizar Lição 1 (prévia)"
    : lessonProgress.allLessonsCompleted
      ? "Revisar curso"
      : lessonProgress.completedLessons > 0
        ? `Continuar na lição ${targetLessonIndex}`
        : "Iniciar curso";

  const completionDescription = describeLessonCompletionState(
    lessonProgress,
    criteria.theoryCompleted,
  );

  const primaryReferences = linkedResources.filter(
    (item) =>
      item.relationRole === "primary_reference" || item.relationRole === "official_doc",
  );
  const complementaryResources = linkedResources.filter(
    (item) =>
      item.relationRole === "complementary" || item.relationRole === "practice_lab",
  );

  const totalMinutes =
    lessonProgress.totalEstimatedMinutes > 0
      ? lessonProgress.totalEstimatedMinutes
      : (content?.estimated_read_minutes ?? topic.estimated_minutes);

  return (
    <div className="space-y-6">
      {/* Banner principal do curso (estilo LetsDefend adaptado ao Dark Mode SOC Academy) */}
      <Card className="overflow-hidden border-[var(--border-accent)] bg-[var(--bg-surface)]">
        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent" className="font-mono">
                  {topicVm.moduleCode} · {topic.code}
                </Badge>
                <TopicStatusBadge status={status} />
                <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
                <Badge variant="success">
                  Curso modular · {lessonProgress.totalLessons} lições
                </Badge>
              </div>

              <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                {topic.title}
              </h1>

              <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {content?.summary || topic.description || topic.objective}
              </p>

              {/* Faixa compacta de métricas reais */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {lessonProgress.totalLessons}
                  </strong>
                  <span>lições estruturadas</span>
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Clock
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <span>
                    ~{totalMinutes} min de estudo (
                    {formatEstimatedDuration(topic.estimated_minutes)} carga total)
                  </span>
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Library
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <span>{linkedResources.length} referência(s) oficial(is)</span>
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <span>
                    {publishedActivities.length > 0 || publishedAssessments.length > 0
                      ? `${publishedActivities.length} lab(s) · ${publishedAssessments.length} avaliação(ões)`
                      : "Prática e avaliação: Em preparação"}
                  </span>
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
              <Link
                href={primaryCtaHref}
                className={buttonClasses({
                  variant: isLocked ? "secondary" : "primary",
                  size: "md",
                })}
              >
                {isLocked ? (
                  <Lock aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Play aria-hidden="true" className="h-4 w-4" />
                )}
                <span>{primaryCtaLabel}</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <span className="text-[11px] text-[var(--text-muted)] sm:text-right">
                {completionDescription.label}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {isLocked && pendingPrerequisites.length > 0 ? (
        <Alert variant="warning" title="Curso bloqueado por pré-requisitos pendentes">
          Para habilitar o registro de progresso nas lições de{" "}
          <strong className="font-mono">{topic.code}</strong>, conclua primeiro:{" "}
          <strong className="font-mono">
            {pendingPrerequisites.map((p) => p.code).join(", ")}
          </strong>
          . Você pode consultar o sumário e inspecionar as lições em modo somente
          leitura.
        </Alert>
      ) : null}

      {/* Grid principal de 2 colunas: Sumário + Referências à esquerda | Progresso + Objetivos + Dependências à direita */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0 space-y-6">
          {/* Sumário Vertical Ordenado das Lições */}
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/65 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Sumário das Lições</CardTitle>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Estude uma lição por vez na ordem recomendada. Abrir uma lição nunca
                    marca conclusão automaticamente.
                  </p>
                </div>
                <Badge variant="default" className="font-mono">
                  {lessonProgress.completedLessons}/{lessonProgress.totalLessons}{" "}
                  concluídas
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <ol
                aria-label={`Sumário ordenado das lições de ${topic.code}`}
                className="divide-y divide-[var(--border-subtle)]"
              >
                {lessons.map((lesson, idx) => {
                  const isNextRecommended =
                    !isLocked && lesson.slug === lessonProgress.nextPendingLessonSlug;
                  const lessonHref = `/estudos/${encodeURIComponent(topic.slug)}/${encodeURIComponent(lesson.slug)}${roadmapQuery}`;

                  return (
                    <li key={lesson.id}>
                      <Link
                        href={lessonHref}
                        className={`group flex flex-col gap-3 px-4 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                          isNextRecommended
                            ? "bg-[var(--bg-surface-active)]/55 hover:bg-[var(--bg-surface-active)]"
                            : "hover:bg-[var(--bg-surface-elevated)]/60"
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                              lesson.completed
                                ? "border-[var(--status-success)]/45 bg-[var(--status-success-soft)] text-[var(--status-success)]"
                                : isLocked
                                  ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]"
                                  : isNextRecommended
                                    ? "border-[var(--accent-cyan)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                                    : "border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]"
                            }`}
                          >
                            {lesson.completed ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : isLocked ? (
                              <Lock className="h-3.5 w-3.5" />
                            ) : (
                              <span className="font-mono text-[11px] font-semibold">
                                {idx + 1}
                              </span>
                            )}
                          </span>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Lição {String(idx + 1).padStart(2, "0")}
                              </span>
                              {isNextRecommended ? (
                                <Badge variant="accent">Próxima lição</Badge>
                              ) : null}
                            </div>

                            <p className="text-sm font-semibold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-cyan)]">
                              {lesson.title}
                            </p>

                            {lesson.summary ? (
                              <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                                {lesson.summary}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-3 pl-10 sm:justify-end sm:pl-0">
                          {lesson.estimated_minutes ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
                              <Clock aria-hidden="true" className="h-3 w-3" />
                              <span>~{lesson.estimated_minutes} min</span>
                            </span>
                          ) : null}

                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                              lesson.completed
                                ? "border-[var(--status-success)]/40 bg-[var(--status-success-soft)] text-[var(--status-success)]"
                                : isLocked
                                  ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]"
                                  : isNextRecommended
                                    ? "border-[var(--border-accent)] bg-[var(--accent-primary)] text-white"
                                    : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] group-hover:border-[var(--border-accent)] group-hover:text-[var(--accent-cyan)]"
                            }`}
                          >
                            <span>
                              {lesson.completed
                                ? "Concluído"
                                : isLocked
                                  ? "Bloqueado"
                                  : isNextRecommended
                                    ? "Iniciar"
                                    : "Abrir"}
                            </span>
                            <ArrowRight aria-hidden="true" className="h-3 w-3" />
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}

                {/* Atividades práticas publicadas (Fase 7) */}
                {publishedActivities.map((act) => (
                  <li key={act.id}>
                    <Link
                      href={`/avaliacoes/laboratorios/${encodeURIComponent(act.slug)}${roadmapQuery}`}
                      className="group flex flex-col gap-3 bg-[var(--bg-surface-elevated)]/35 px-4 py-4 transition-colors hover:bg-[var(--bg-surface-elevated)]/75 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                            act.approved
                              ? "border-[var(--status-success)]/45 bg-[var(--status-success-soft)] text-[var(--status-success)]"
                              : isLocked
                                ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]"
                                : "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                          }`}
                        >
                          {act.approved ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <FlaskConical className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                              Laboratório Prático
                            </span>
                            {act.isMandatory ? (
                              <Badge variant="default">Obrigatório</Badge>
                            ) : null}
                          </div>
                          <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-cyan)]">
                            {act.title}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {act.approved
                              ? "Entrega prática aprovada e sincronizada com o Roadmap."
                              : act.submissionsCount > 0
                                ? `${act.submissionsCount} entrega(s) registrada(s) · aguardando aprovação ou revisão.`
                                : "Execução externa com registro de relatório e evidências privadas."}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex w-fit shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                          act.approved
                            ? "border-[var(--status-success)]/40 bg-[var(--status-success-soft)] text-[var(--status-success)]"
                            : isLocked
                              ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]"
                              : "border-[var(--border-accent)] bg-[var(--bg-surface)] text-[var(--accent-cyan)]"
                        }`}
                      >
                        <span>
                          {act.approved
                            ? "Aprovado"
                            : isLocked
                              ? "Bloqueado"
                              : "Abrir lab"}
                        </span>
                        <ArrowRight aria-hidden="true" className="h-3 w-3" />
                      </span>
                    </Link>
                  </li>
                ))}

                {/* Avaliações teóricas publicadas (Fase 7) */}
                {publishedAssessments.map((asmt) => (
                  <li key={asmt.id}>
                    <Link
                      href={`/avaliacoes/provas/${encodeURIComponent(asmt.slug)}${roadmapQuery}`}
                      className="group flex flex-col gap-3 bg-[var(--bg-surface-elevated)]/35 px-4 py-4 transition-colors hover:bg-[var(--bg-surface-elevated)]/75 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                            asmt.passed
                              ? "border-[var(--status-success)]/45 bg-[var(--status-success-soft)] text-[var(--status-success)]"
                              : isLocked
                                ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]"
                                : "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                          }`}
                        >
                          {asmt.passed ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <ClipboardCheck className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                              Avaliação Teórica ({asmt.questionsCount} questões · mín.{" "}
                              {asmt.passingScorePercent}%)
                            </span>
                            {asmt.isMandatory ? (
                              <Badge variant="default">Obrigatória</Badge>
                            ) : null}
                          </div>
                          <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-cyan)]">
                            {asmt.title}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {asmt.passed
                              ? `Aprovado (melhor nota: ${asmt.bestScorePercent}%) · histórico imutável disponível.`
                              : asmt.hasInProgressAttempt
                                ? "Tentativa em andamento aguardando finalização."
                                : asmt.attemptsCount > 0
                                  ? `Última nota: ${asmt.latestScorePercent}% (${asmt.attemptsCount} tentativa(s)).`
                                  : "Correção automática no servidor com explicações técnicas após o envio."}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex w-fit shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                          asmt.passed
                            ? "border-[var(--status-success)]/40 bg-[var(--status-success-soft)] text-[var(--status-success)]"
                            : isLocked
                              ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]"
                              : "border-[var(--border-accent)] bg-[var(--accent-primary)] text-white"
                        }`}
                      >
                        <span>
                          {asmt.passed
                            ? `Aprovado (${asmt.bestScorePercent}%)`
                            : isLocked
                              ? "Bloqueado"
                              : asmt.hasInProgressAttempt
                                ? "Retomar"
                                : "Fazer prova"}
                        </span>
                        <ArrowRight aria-hidden="true" className="h-3 w-3" />
                      </span>
                    </Link>
                  </li>
                ))}

                {/* Estado honesto apenas quando ainda não há lab/prova publicados neste tópico */}
                {publishedActivities.length === 0 &&
                publishedAssessments.length === 0 ? (
                  <li className="flex flex-col gap-2 bg-[var(--bg-canvas)]/40 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                      >
                        <GraduationCap className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-sm font-medium text-[var(--text-secondary)]">
                          Laboratório Prático e Avaliação do Módulo
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          Ainda não há laboratório ou avaliação publicados para este
                          tópico. A central de Avaliações já está ativa para os tópicos
                          piloto publicados.
                        </p>
                      </div>
                    </div>
                    <Badge variant="muted" className="w-fit shrink-0">
                      Em preparação editorial
                    </Badge>
                  </li>
                ) : null}
              </ol>
            </CardContent>
          </Card>

          {/* Referências Oficiais e Materiais Complementares vinculados */}
          <Card id="referencias-biblioteca" className="scroll-mt-24">
            <CardHeader className="border-b border-[var(--border-subtle)] pb-4">
              <div>
                <CardTitle className="text-base">
                  Referências Oficiais e Materiais Complementares
                </CardTitle>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Fontes técnicas verificadas catalogadas na Biblioteca da SOC Academy e
                  vinculadas a este curso.
                </p>
              </div>
              <Link
                href="/biblioteca"
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                <Library aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Abrir Biblioteca</span>
              </Link>
            </CardHeader>

            <CardContent className="space-y-5 pt-4">
              {primaryReferences.length > 0 ? (
                <div className="space-y-2.5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                    Documentação Oficial e Referências Principais (
                    {primaryReferences.length})
                  </h2>
                  <div className="grid gap-3 md:grid-cols-2">
                    {primaryReferences.map((item) => (
                      <a
                        key={item.linkId}
                        href={item.resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex flex-col justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 transition-colors hover:border-[var(--border-accent)] hover:bg-[var(--bg-surface-hover)]"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-cyan)]">
                              {item.resource.title}
                            </p>
                            <ExternalLink
                              aria-hidden="true"
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                            />
                          </div>
                          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                            {item.resource.description}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <Badge variant="accent">
                            {item.resource.source_label ||
                              RELATION_ROLE_LABELS[item.relationRole]}
                          </Badge>
                          <Badge variant="default">{item.resource.institution}</Badge>
                          <Badge variant="muted">
                            {MATERIAL_TYPE_LABELS[item.resource.material_type]}
                          </Badge>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}

              {complementaryResources.length > 0 ? (
                <div className="space-y-2.5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Materiais Complementares e Frameworks (
                    {complementaryResources.length})
                  </h2>
                  <div className="grid gap-3 md:grid-cols-2">
                    {complementaryResources.map((item) => (
                      <a
                        key={item.linkId}
                        href={item.resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex flex-col justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-cyan)]">
                              {item.resource.title}
                            </p>
                            <ExternalLink
                              aria-hidden="true"
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                            />
                          </div>
                          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                            {item.resource.description}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <Badge variant="default">
                            {item.resource.source_label ||
                              RELATION_ROLE_LABELS[item.relationRole]}
                          </Badge>
                          <Badge variant="muted">{item.resource.institution}</Badge>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}

              {linkedResources.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  Nenhum recurso da Biblioteca vinculado a este curso até o momento.
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* Navegação entre cursos do Roadmap */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {study.previousTopic ? (
              <Link
                href={`/estudos/${encodeURIComponent(study.previousTopic.slug)}${roadmapQuery}`}
                className={buttonClasses({ variant: "ghost", size: "sm" })}
              >
                <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                <span>
                  Anterior: {study.previousTopic.code} —{" "}
                  {study.previousTopic.title.slice(0, 34)}
                  {study.previousTopic.title.length > 34 ? "..." : ""}
                </span>
              </Link>
            ) : (
              <Link
                href="/cursos"
                className={buttonClasses({ variant: "ghost", size: "sm" })}
              >
                <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Voltar ao catálogo de cursos</span>
              </Link>
            )}

            {study.nextTopic ? (
              <Link
                href={`/estudos/${encodeURIComponent(study.nextTopic.slug)}${roadmapQuery}`}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                <span>
                  Próximo: {study.nextTopic.code} — {study.nextTopic.title.slice(0, 34)}
                  {study.nextTopic.title.length > 34 ? "..." : ""}
                </span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </div>
        </div>

        {/* Coluna lateral direita: Seu Progresso, Objetivos Esperados e Dependências */}
        <aside
          aria-label="Progresso e contexto do curso"
          className="min-w-0 space-y-4 xl:sticky xl:top-20"
        >
          {/* Card: Seu Progresso */}
          <Card className="border-[var(--border-strong)]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                  Seu Progresso
                </CardTitle>
                <span className="font-mono text-sm font-bold text-[var(--accent-cyan)]">
                  {lessonProgress.progressPercent}%
                </span>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 text-xs">
              <div className="space-y-2">
                <ProgressBar
                  value={lessonProgress.progressPercent}
                  label={`Progresso granular das lições de ${topic.code}`}
                />
                <p className="font-medium text-[var(--text-primary)]">
                  {lessonProgress.completedLessons} de {lessonProgress.totalLessons}{" "}
                  lições concluídas
                </p>
                {completionDescription.hasPendingComplementaryLessons ? (
                  <Alert variant="info">
                    Este tópico permanece concluído no Roadmap, mas possui{" "}
                    {lessonProgress.pendingLessons} lição(ões) complementar(es)
                    disponível(is) para estudo.
                  </Alert>
                ) : null}
              </div>

              <ul className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <li className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                    {criteria.theoryCompleted ? (
                      <CheckCircle2
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-[var(--status-success)]"
                      />
                    ) : (
                      <Circle
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-[var(--text-muted)]"
                      />
                    )}
                    <span>Estudo teórico (lições)</span>
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {criteria.theoryCompleted
                      ? "Concluído"
                      : `${lessonProgress.completedLessons}/${lessonProgress.totalLessons}`}
                  </span>
                </li>

                <li className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                    {criteria.activityCompleted ? (
                      <CheckCircle2
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-[var(--status-success)]"
                      />
                    ) : (
                      <Circle
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-[var(--text-muted)]"
                      />
                    )}
                    <span>Laboratório prático</span>
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {!criteria.requireActivity
                      ? "Opcional"
                      : criteria.activityCompleted
                        ? "Aprovado"
                        : "Obrigatório"}
                  </span>
                </li>

                <li className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                    {criteria.assessmentPassed ? (
                      <CheckCircle2
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-[var(--status-success)]"
                      />
                    ) : (
                      <Circle
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-[var(--text-muted)]"
                      />
                    )}
                    <span>Avaliação do módulo</span>
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {!criteria.requireAssessment
                      ? "Opcional"
                      : criteria.assessmentPassed
                        ? "Aprovado"
                        : "Obrigatória"}
                  </span>
                </li>
              </ul>

              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                {criteria.requireActivity || criteria.requireAssessment
                  ? `Este curso exige todos os critérios obrigatórios (${[
                      criteria.requireTheory && "lições teóricas",
                      criteria.requireActivity && "laboratório aprovado",
                      criteria.requireAssessment && "aprovação na prova",
                    ]
                      .filter(Boolean)
                      .join(" + ")}) para concluir no Roadmap e liberar dependentes.`
                  : `Ao concluir todas as ${lessonProgress.totalLessons} lições, o estudo teórico é finalizado automaticamente e os próximos cursos dependentes no Roadmap são desbloqueados.`}
              </p>

              {!isLocked && criteria.theoryCompleted ? (
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  disabled={isPending}
                  onClick={() => onToggleTheory(false)}
                >
                  <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Reabrir conclusão curricular</span>
                </Button>
              ) : null}
            </CardContent>
          </Card>

          {/* Card: Objetivos Esperados */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                <Target
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                />
                <span>Objetivos Esperados</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {content && content.learning_objectives.length > 0 ? (
                <ul className="space-y-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {content.learning_objectives.map((objective, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <ShieldCheck
                        aria-hidden="true"
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-cyan)]"
                      />
                      <span>{objective}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {topic.objective}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Card: Pré-requisitos e Desbloqueios */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                Pré-requisitos e Desbloqueios
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <p className="font-medium text-[var(--text-primary)]">
                  Pré-requisitos ({prerequisites.length})
                </p>
                {prerequisites.length === 0 ? (
                  <p className="text-[var(--text-muted)]">
                    Nenhum pré-requisito. Ponto de entrada da trilha.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {prerequisites.map((ref) => (
                      <li key={ref.id}>
                        <Link
                          href={`/estudos/${encodeURIComponent(ref.slug)}${roadmapQuery}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1.5 transition-colors hover:border-[var(--border-accent)]"
                        >
                          <span className="truncate text-[var(--text-primary)]">
                            <span className="font-mono text-[var(--accent-cyan)]">
                              {ref.code}
                            </span>{" "}
                            {ref.title}
                          </span>
                          <TopicStatusBadge status={ref.status} compact />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                <p className="font-medium text-[var(--text-primary)]">
                  Desbloqueia ({dependents.length})
                </p>
                {dependents.length === 0 ? (
                  <p className="text-[var(--text-muted)]">
                    Nenhum dependente direto configurado.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {dependents.map((ref) => (
                      <li key={ref.id}>
                        <Link
                          href={`/estudos/${encodeURIComponent(ref.slug)}${roadmapQuery}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1.5 transition-colors hover:border-[var(--border-accent)]"
                        >
                          <span className="truncate text-[var(--text-primary)]">
                            <span className="font-mono text-[var(--accent-cyan)]">
                              {ref.code}
                            </span>{" "}
                            {ref.title}
                          </span>
                          <TopicStatusBadge status={ref.status} compact />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
