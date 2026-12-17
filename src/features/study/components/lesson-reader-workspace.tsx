"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  GraduationCap,
  Lock,
  Map,
  RotateCcw,
  Target,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { TopicStatusBadge } from "@/features/roadmaps/components/status-badge";
import { toggleLessonCompletionAction } from "@/features/study/actions";
import type { LessonReaderViewModel } from "@/features/study/domain/types";
import { SafeMarkdownRenderer } from "./safe-markdown-renderer";

interface LessonReaderWorkspaceProps {
  reader: LessonReaderViewModel;
}

export function LessonReaderWorkspace({ reader }: LessonReaderWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const {
    roadmapId,
    roadmapSlug,
    topicVm,
    lesson,
    lessonCompleted,
    lessons,
    lessonProgress,
    previousLesson,
    nextLesson,
  } = reader;

  const { topic, status, pendingPrerequisites } = topicVm;
  const isLocked = status === "locked";
  const roadmapQuery = `?roadmap=${encodeURIComponent(roadmapSlug)}`;
  const courseHref = `/estudos/${encodeURIComponent(topic.slug)}${roadmapQuery}`;

  const currentLessonNumber =
    lessons.findIndex((item) => item.id === lesson.id) + 1 || lesson.sort_order;

  const makeLessonHref = (slug: string) =>
    `/estudos/${encodeURIComponent(topic.slug)}/${encodeURIComponent(slug)}${roadmapQuery}`;

  const handleSetCompletion = (completed: boolean, advanceToNext: boolean) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleLessonCompletionAction({
        roadmapId,
        topicId: topic.id,
        lessonId: lesson.id,
        completed,
      });

      if (!res.ok) {
        setFeedback({ variant: "error", text: res.message });
        return;
      }

      if (completed && advanceToNext && nextLesson) {
        router.push(makeLessonHref(nextLesson.slug));
        router.refresh();
        return;
      }

      setFeedback({ variant: "success", text: res.message });
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Navegação estrutural da lição"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]"
        >
          <Link
            href="/roadmap"
            className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-cyan)]"
          >
            <Map aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Roadmap</span>
          </Link>
          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          <Link
            href={courseHref}
            className="font-mono text-[var(--accent-cyan)] transition-colors hover:text-[var(--accent-primary)]"
          >
            {topic.code}
          </Link>
          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          <span className="font-medium text-[var(--text-primary)]">
            Lição {currentLessonNumber} de {lessonProgress.totalLessons}
          </span>
        </nav>

        <Link
          href={courseHref}
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Voltar ao curso ({topic.code})</span>
        </Link>
      </div>

      {/* Layout de 2 colunas: Sidebar esquerda de lições + Área focada de leitura */}
      <div className="grid items-start gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        {/* Sidebar esquerda — Todas as lições */}
        <aside
          aria-label="Lista de lições do curso"
          className="min-w-0 xl:sticky xl:top-20"
        >
          <Card className="overflow-hidden border-[var(--border-strong)]">
            <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/80 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  aria-expanded={mobileMenuOpen}
                  className="inline-flex items-center gap-2 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] xl:pointer-events-none"
                >
                  <BookOpen
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <span>Todas as lições</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 text-[var(--text-muted)] transition-transform xl:hidden ${
                      mobileMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <div className="flex items-center gap-1">
                  {previousLesson ? (
                    <Link
                      href={makeLessonHref(previousLesson.slug)}
                      aria-label={`Ir para lição anterior: ${previousLesson.title}`}
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-cyan)]"
                    >
                      <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                    </Link>
                  ) : (
                    <span
                      aria-disabled="true"
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] opacity-50"
                    >
                      <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                    </span>
                  )}

                  {nextLesson ? (
                    <Link
                      href={makeLessonHref(nextLesson.slug)}
                      aria-label={`Ir para próxima lição: ${nextLesson.title}`}
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-cyan)]"
                    >
                      <ChevronRight aria-hidden="true" className="h-4 w-4" />
                    </Link>
                  ) : (
                    <span
                      aria-disabled="true"
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] opacity-50"
                    >
                      <ChevronRight aria-hidden="true" className="h-4 w-4" />
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="truncate font-medium text-[var(--text-secondary)]">
                    {topic.code} · {lessonProgress.completedLessons}/
                    {lessonProgress.totalLessons} concluídas
                  </span>
                  <span className="font-mono font-semibold text-[var(--accent-cyan)]">
                    {lessonProgress.progressPercent}%
                  </span>
                </div>
                <ProgressBar
                  value={lessonProgress.progressPercent}
                  label={`Progresso de ${topic.code}`}
                />
              </div>
            </div>

            <nav
              aria-label={`Lições do curso ${topic.code}`}
              className={`${mobileMenuOpen ? "block" : "hidden xl:block"} max-h-[65vh] overflow-y-auto p-2`}
            >
              <ol className="space-y-1">
                {lessons.map((item, idx) => {
                  const isCurrent = item.id === lesson.id;
                  return (
                    <li key={item.id}>
                      <Link
                        href={makeLessonHref(item.slug)}
                        aria-current={isCurrent ? "page" : undefined}
                        className={`flex items-start gap-2.5 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                          isCurrent
                            ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]"
                            : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span aria-hidden="true" className="mt-0.5 shrink-0">
                          {item.completed ? (
                            <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" />
                          ) : isLocked ? (
                            <Lock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          ) : isCurrent ? (
                            <Circle className="h-4 w-4 fill-[var(--accent-cyan)]/25 text-[var(--accent-cyan)]" />
                          ) : (
                            <Circle className="h-4 w-4 text-[var(--text-muted)]" />
                          )}
                        </span>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p
                            className={`leading-snug ${
                              isCurrent
                                ? "font-semibold text-[var(--text-primary)]"
                                : ""
                            }`}
                          >
                            <span className="font-mono text-[10px] text-[var(--text-muted)]">
                              {String(idx + 1).padStart(2, "0")}.{" "}
                            </span>
                            {item.title}
                          </p>
                          {item.estimated_minutes ? (
                            <span className="block font-mono text-[10px] text-[var(--text-muted)]">
                              ~{item.estimated_minutes} min
                            </span>
                          ) : null}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-2 border-t border-[var(--border-subtle)] px-2.5 pt-2.5 pb-1">
                <Link
                  href="/avaliacoes"
                  className="flex items-center gap-2 text-[11px] font-medium text-[var(--accent-cyan)] hover:text-[var(--accent-primary)]"
                >
                  <GraduationCap aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  <span>Avaliações e Laboratórios</span>
                </Link>
              </div>
            </nav>
          </Card>
        </aside>

        {/* Área principal focada em uma única lição */}
        <article className="min-w-0 space-y-5">
          {/* Cabeçalho da lição */}
          <Card className="p-5 sm:p-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent" className="font-mono">
                  {topic.code} · Lição {currentLessonNumber} de{" "}
                  {lessonProgress.totalLessons}
                </Badge>
                <TopicStatusBadge status={status} compact />
                {lessonCompleted ? (
                  <Badge variant="success" className="inline-flex items-center gap-1">
                    <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
                    <span>Lição concluída</span>
                  </Badge>
                ) : null}
                {lesson.estimated_minutes ? (
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                    <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>~{lesson.estimated_minutes} min</span>
                  </span>
                ) : null}
              </div>

              <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                {lesson.title}
              </h1>

              {lesson.objective ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-accent)] bg-[var(--accent-primary-soft)]/50 p-3.5">
                  <Target
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-cyan)]"
                  />
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                      Objetivo desta lição
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                      {lesson.objective}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </Card>

          {isLocked && pendingPrerequisites.length > 0 ? (
            <Alert
              variant="warning"
              title="Modo somente leitura (pré-requisitos pendentes)"
            >
              Conclua{" "}
              <strong className="font-mono">
                {pendingPrerequisites.map((p) => p.code).join(", ")}
              </strong>{" "}
              no Roadmap para desbloquear o registro de conclusão das lições de{" "}
              <strong className="font-mono">{topic.code}</strong>.
            </Alert>
          ) : null}

          {feedback ? <Alert variant={feedback.variant}>{feedback.text}</Alert> : null}

          {/* Corpo didático com fotografias reais, diagramas SVG, tabelas e comandos */}
          <Card className="p-5 sm:p-8">
            <SafeMarkdownRenderer markdown={lesson.body_markdown} />
          </Card>

          {/* Resumo da lição */}
          {lesson.key_takeaways.length > 0 ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Pontos-Chave desta Lição</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {lesson.key_takeaways.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5"
                    >
                      <CheckCircle2
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-cyan)]"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          {/* Barra explícita de conclusão e navegação entre lições */}
          <Card className="border-[var(--border-strong)]">
            <CardContent className="space-y-4 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {lessonCompleted
                      ? "Lição registrada como concluída"
                      : "Concluir esta lição"}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {isLocked
                      ? "A conclusão explícita será liberada assim que os pré-requisitos do curso forem concluídos."
                      : lessonCompleted
                        ? "Você pode avançar para a próxima lição ou reabrir esta lição para revisão."
                        : "Abrir uma lição não marca conclusão automaticamente. Confirme abaixo quando dominar o conteúdo."}
                  </p>
                </div>

                {!isLocked ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {!lessonCompleted ? (
                      <>
                        {nextLesson ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleSetCompletion(true, false)}
                          >
                            <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>Apenas concluir</span>
                          </Button>
                        ) : null}
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleSetCompletion(true, Boolean(nextLesson))}
                        >
                          <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>
                            {nextLesson
                              ? "Concluir lição e ir para a próxima"
                              : "Concluir última lição do curso"}
                          </span>
                          {nextLesson ? (
                            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                          ) : null}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleSetCompletion(false, false)}
                        >
                          <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>Reabrir lição</span>
                        </Button>
                        {nextLesson ? (
                          <Link
                            href={makeLessonHref(nextLesson.slug)}
                            className={buttonClasses({
                              variant: "primary",
                              size: "sm",
                            })}
                          >
                            <span>Ir para a próxima lição</span>
                            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <Link
                            href={courseHref}
                            className={buttonClasses({
                              variant: "primary",
                              size: "sm",
                            })}
                          >
                            <span>Voltar à visão geral do curso</span>
                            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Navegação anterior / próxima lição */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
                {previousLesson ? (
                  <Link
                    href={makeLessonHref(previousLesson.slug)}
                    className={buttonClasses({ variant: "ghost", size: "sm" })}
                  >
                    <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>
                      Anterior: {previousLesson.title.slice(0, 42)}
                      {previousLesson.title.length > 42 ? "..." : ""}
                    </span>
                  </Link>
                ) : (
                  <Link
                    href={courseHref}
                    className={buttonClasses({ variant: "ghost", size: "sm" })}
                  >
                    <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Visão geral do curso</span>
                  </Link>
                )}

                {nextLesson ? (
                  <Link
                    href={makeLessonHref(nextLesson.slug)}
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                  >
                    <span>
                      Próxima: {nextLesson.title.slice(0, 42)}
                      {nextLesson.title.length > 42 ? "..." : ""}
                    </span>
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <Link
                    href="/roadmap"
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                  >
                    <span>Ver progresso no Roadmap</span>
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>
        </article>
      </div>
    </div>
  );
}
