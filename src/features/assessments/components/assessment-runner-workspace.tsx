"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  History,
  Play,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import {
  DIFFICULTY_META,
  TopicStatusBadge,
} from "@/features/roadmaps/components/status-badge";
import {
  saveAttemptAnswerAction,
  startAssessmentAttemptAction,
  submitAssessmentAttemptAction,
} from "@/features/assessments/actions";
import {
  QUESTION_TYPE_LABELS,
  type AssessmentRunnerViewModel,
} from "@/features/assessments/domain/types";

interface AssessmentRunnerWorkspaceProps {
  vm: AssessmentRunnerViewModel;
}

function formatDurationSeconds(seconds: number | null): string {
  if (seconds === null || seconds < 0) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}min ${secs}s`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AssessmentRunnerWorkspace({ vm }: AssessmentRunnerWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const [answers, setAnswers] = useState<Record<string, string>>(
    () => vm.activeAttempt?.savedAnswers ?? {},
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(
    () => vm.submittedReviews[0]?.attempt.id ?? null,
  );

  const { topicVm, assessment, activeAttempt, submittedReviews } = vm;
  const { topic, status, pendingPrerequisites } = topicVm;
  const isLocked = status === "locked";
  const roadmapQuery = `?roadmap=${encodeURIComponent(vm.roadmapSlug)}`;

  const activeQuestions = useMemo(
    () => activeAttempt?.questions ?? [],
    [activeAttempt],
  );
  const currentQuestion = activeQuestions[currentIndex] ?? null;
  const answeredCount = useMemo(
    () => activeQuestions.filter((q) => Boolean(answers[q.id])).length,
    [activeQuestions, answers],
  );
  const answerPercent =
    activeQuestions.length > 0
      ? Math.round((answeredCount / activeQuestions.length) * 100)
      : 0;
  const allAnswered =
    activeQuestions.length > 0 && answeredCount === activeQuestions.length;

  const activeReview =
    submittedReviews.find((r) => r.attempt.id === selectedReviewId) ??
    submittedReviews[0] ??
    null;

  const handleStartAttempt = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await startAssessmentAttemptAction({
        roadmapId: vm.roadmapId,
        assessmentId: assessment.id,
      });
      setFeedback({ variant: res.ok ? "info" : "error", text: res.message });
      if (res.ok) {
        setCurrentIndex(0);
        setConfirmingSubmit(false);
        router.refresh();
      }
    });
  };

  const handleSelectOption = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    if (activeAttempt) {
      void saveAttemptAnswerAction({
        attemptId: activeAttempt.attempt.id,
        questionId,
        selectedOptionId: optionId,
      });
    }
  };

  const handleFinalSubmit = () => {
    if (!activeAttempt || isPending) return;
    setFeedback(null);

    const payloadAnswers = activeQuestions
      .filter((q) => Boolean(answers[q.id]))
      .map((q) => ({
        questionId: q.id,
        selectedOptionId: answers[q.id]!,
      }));

    startTransition(async () => {
      const res = await submitAssessmentAttemptAction({
        roadmapId: vm.roadmapId,
        attemptId: activeAttempt.attempt.id,
        answers: payloadAnswers,
      });
      setFeedback({
        variant: res.ok ? (res.data?.passed ? "success" : "info") : "error",
        text: res.message,
      });
      if (res.ok) {
        setConfirmingSubmit(false);
        setSelectedReviewId(activeAttempt.attempt.id);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Navegação superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Navegação estrutural da avaliação"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]"
        >
          <Link
            href="/avaliacoes"
            className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-cyan)]"
          >
            Avaliações
          </Link>
          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          <Link
            href={`/estudos/${encodeURIComponent(topic.slug)}${roadmapQuery}`}
            className="font-mono text-[var(--accent-cyan)] hover:text-[var(--accent-primary)]"
          >
            {topic.code}
          </Link>
          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          <span className="font-medium text-[var(--text-primary)]">Prova Objetiva</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/estudos/${encodeURIComponent(topic.slug)}${roadmapQuery}`}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Revisar lições ({topic.code})</span>
          </Link>
          <Link
            href="/avaliacoes"
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Central</span>
          </Link>
        </div>
      </div>

      {/* Cabeçalho da Avaliação */}
      <Card className="border-[var(--border-accent)] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent" className="font-mono">
                {topicVm.moduleCode} · {topic.code}
              </Badge>
              <TopicStatusBadge status={status} />
              {vm.hasPassed ? (
                <Badge variant="success">
                  Aprovado · Melhor nota: {vm.bestScorePercent}%
                </Badge>
              ) : null}
              {assessment.is_mandatory ? (
                <Badge variant="default">Critério obrigatório</Badge>
              ) : null}
            </div>

            <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              {assessment.title}
            </h1>

            <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {assessment.description}
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <ClipboardCheck
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                />
                <span>
                  {vm.questionsCount} questões ({vm.maxPoints} pts)
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                />
                <span>Nota mínima: {assessment.passing_score_percent}%</span>
              </span>
              {assessment.estimated_minutes ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <span>Tempo sugerido: ~{assessment.estimated_minutes} min</span>
                </span>
              ) : null}
              <span>{submittedReviews.length} tentativa(s) finalizada(s)</span>
            </div>
          </div>

          {!activeAttempt && !isLocked ? (
            <div className="shrink-0">
              <Button
                variant="primary"
                size="md"
                disabled={isPending || vm.questionsCount === 0}
                onClick={handleStartAttempt}
              >
                {submittedReviews.length > 0 ? (
                  <RotateCcw aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Play aria-hidden="true" className="h-4 w-4" />
                )}
                <span>
                  {submittedReviews.length > 0
                    ? "Iniciar nova tentativa"
                    : "Iniciar avaliação"}
                </span>
              </Button>
            </div>
          ) : null}
        </div>
      </Card>

      {isLocked && pendingPrerequisites.length > 0 ? (
        <Alert variant="warning" title="Avaliação bloqueada por pré-requisitos">
          Conclua{" "}
          <strong className="font-mono">
            {pendingPrerequisites.map((p) => p.code).join(", ")}
          </strong>{" "}
          no Roadmap para desbloquear esta avaliação. O gabarito permanece protegido no
          servidor.
        </Alert>
      ) : null}

      {feedback ? <Alert variant={feedback.variant}>{feedback.text}</Alert> : null}

      {/* MODO 1: Tentativa em Andamento (Zero gabarito / zero explicação expostos!) */}
      {activeAttempt && currentQuestion ? (
        <div className="space-y-5">
          <Card className="p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                  Tentativa #{activeAttempt.attempt.attempt_number} em andamento
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Questão {currentIndex + 1} de {activeQuestions.length} ·{" "}
                  {answeredCount} de {activeQuestions.length} respondida(s)
                </p>
              </div>
              <div className="w-full sm:w-52">
                <ProgressBar
                  value={answerPercent}
                  label="Progresso de respostas da avaliação"
                />
              </div>
            </div>

            {/* Navegação rápida entre questões */}
            <div
              role="navigation"
              aria-label="Navegação entre questões"
              className="mt-4 flex flex-wrap gap-1.5"
            >
              {activeQuestions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = Boolean(answers[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={`Ir para questão ${idx + 1}${isAnswered ? " (respondida)" : ""}`}
                    onClick={() => {
                      setCurrentIndex(idx);
                      setConfirmingSubmit(false);
                    }}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors ${
                      isCurrent
                        ? "border-[var(--accent-cyan)] bg-[var(--accent-primary)] text-white"
                        : isAnswered
                          ? "border-[var(--status-success)]/45 bg-[var(--status-success-soft)] text-[var(--status-success)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Card da Questão Atual */}
          <Card className="p-5 sm:p-6">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent" className="font-mono">
                  Questão {currentIndex + 1} / {activeQuestions.length}
                </Badge>
                <Badge variant="default">
                  {QUESTION_TYPE_LABELS[currentQuestion.question_type]}
                </Badge>
                <Badge variant={DIFFICULTY_META[currentQuestion.difficulty].variant}>
                  {DIFFICULTY_META[currentQuestion.difficulty].label}
                </Badge>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {currentQuestion.points}{" "}
                  {currentQuestion.points === 1 ? "ponto" : "pontos"}
                </span>
              </div>

              <h2 className="text-base font-semibold leading-relaxed text-[var(--text-primary)] sm:text-lg">
                {currentQuestion.prompt}
              </h2>

              <div
                role="radiogroup"
                aria-label={`Alternativas da questão ${currentIndex + 1}`}
                className="space-y-2.5"
              >
                {currentQuestion.options.map((opt) => {
                  const selected = answers[currentQuestion.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleSelectOption(currentQuestion.id, opt.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                        selected
                          ? "border-[var(--accent-cyan)] bg-[var(--accent-primary-soft)] ring-1 ring-[var(--accent-cyan)]/30"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${
                          selected
                            ? "border-[var(--accent-cyan)] bg-[var(--accent-primary)] text-white"
                            : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                        }`}
                      >
                        {opt.label}
                      </span>
                      <span className="text-sm leading-relaxed text-[var(--text-primary)]">
                        {opt.option_text}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Barra de navegação e envio */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
                >
                  <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Questão anterior</span>
                </Button>

                <div className="flex flex-wrap items-center gap-2">
                  {currentIndex < activeQuestions.length - 1 ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        setCurrentIndex((idx) =>
                          Math.min(activeQuestions.length - 1, idx + 1),
                        )
                      }
                    >
                      <span>Próxima questão</span>
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}

                  <Button
                    variant={
                      currentIndex === activeQuestions.length - 1
                        ? "primary"
                        : "outline"
                    }
                    size="sm"
                    disabled={!allAnswered || isPending}
                    onClick={() => setConfirmingSubmit(true)}
                  >
                    <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Finalizar e corrigir</span>
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          {/* Confirmação explícita antes do envio final */}
          {confirmingSubmit ? (
            <Card className="border-[var(--status-warning)]/45 bg-[var(--status-warning-soft)]/30 p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    aria-hidden="true"
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-warning)]"
                  />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Confirmar envio definitivo da Tentativa #
                      {activeAttempt.attempt.attempt_number}?
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      Você respondeu todas as {activeQuestions.length} questões. Após o
                      envio, a correção será executada exclusivamente no servidor, esta
                      tentativa se tornará imutável no histórico e o gabarito comentado
                      será exibido.
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isPending}
                    onClick={() => setConfirmingSubmit(false)}
                  >
                    Revisar respostas
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={isPending}
                    onClick={handleFinalSubmit}
                  >
                    <span>
                      {isPending ? "Corrigindo no servidor..." : "Confirmar envio"}
                    </span>
                  </Button>
                </div>
              </div>
            </Card>
          ) : null}
        </div>
      ) : (
        /* MODO 2: Instruções + Histórico Imutável e Feedback Pós-Envio */
        <div className="space-y-6">
          {assessment.instructions ? (
            <Card className="p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                Instruções da Avaliação
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {assessment.instructions}
              </p>
            </Card>
          ) : null}

          {submittedReviews.length > 0 && activeReview ? (
            <div className="space-y-5">
              {/* Seletor de tentativas imutáveis */}
              <Card className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    <History aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>
                      Histórico Imutável de Tentativas ({submittedReviews.length})
                    </span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {submittedReviews.map((rev) => {
                      const active = rev.attempt.id === activeReview.attempt.id;
                      return (
                        <button
                          key={rev.attempt.id}
                          type="button"
                          onClick={() => setSelectedReviewId(rev.attempt.id)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                            active
                              ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          #{rev.attempt.attempt_number} · {rev.attempt.score_percent}% (
                          {rev.attempt.passed ? "Aprovado" : "Reprovado"})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Card>

              {/* Banner do Resultado da Tentativa Selecionada */}
              <Card
                className={`p-5 ${
                  activeReview.attempt.passed
                    ? "border-[var(--status-success)]/50 bg-[var(--status-success-soft)]/30"
                    : "border-[var(--status-danger)]/50 bg-[var(--status-danger-soft)]/25"
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {activeReview.attempt.passed ? (
                        <CheckCircle2
                          aria-hidden="true"
                          className="h-5 w-5 text-[var(--status-success)]"
                        />
                      ) : (
                        <XCircle
                          aria-hidden="true"
                          className="h-5 w-5 text-[var(--status-danger)]"
                        />
                      )}
                      <h2 className="text-base font-bold text-[var(--text-primary)]">
                        Tentativa #{activeReview.attempt.attempt_number} —{" "}
                        {activeReview.attempt.passed ? "Aprovado" : "Reprovado"} (
                        {activeReview.attempt.score_percent}%)
                      </h2>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {activeReview.attempt.feedback_summary}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-4 font-mono text-xs text-[var(--text-secondary)]">
                    <div>
                      <span className="block text-[10px] uppercase text-[var(--text-muted)]">
                        Pontuação
                      </span>
                      <strong className="text-[var(--text-primary)]">
                        {activeReview.attempt.earned_points}/
                        {activeReview.attempt.max_points} pts
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[var(--text-muted)]">
                        Acertos
                      </span>
                      <strong className="text-[var(--text-primary)]">
                        {activeReview.attempt.correct_count}/
                        {activeReview.attempt.total_questions}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[var(--text-muted)]">
                        Duração
                      </span>
                      <strong className="text-[var(--text-primary)]">
                        {formatDurationSeconds(activeReview.attempt.duration_seconds)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[var(--text-muted)]">
                        Enviada em
                      </span>
                      <strong className="text-[var(--text-primary)]">
                        {formatDateTime(activeReview.attempt.submitted_at)}
                      </strong>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Correção Detalhada e Explicações Pós-Envio */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Correção Detalhada e Explicações Técnicas
                </h3>
                {activeReview.questions.map((q, idx) => (
                  <Card
                    key={q.questionId}
                    className={`p-4 sm:p-5 ${
                      q.isCorrect
                        ? "border-[var(--status-success)]/35"
                        : "border-[var(--status-danger)]/35"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="default" className="font-mono">
                            Q{idx + 1}
                          </Badge>
                          <Badge variant={q.isCorrect ? "success" : "danger"}>
                            {q.isCorrect
                              ? `Correta (+${q.pointsAwarded} pt${q.pointsAwarded > 1 ? "s" : ""})`
                              : `Incorreta (0/${q.points} pt${q.points > 1 ? "s" : ""})`}
                          </Badge>
                          <Badge variant={DIFFICULTY_META[q.difficulty].variant}>
                            {DIFFICULTY_META[q.difficulty].label}
                          </Badge>
                        </div>
                      </div>

                      <p className="text-sm font-semibold leading-relaxed text-[var(--text-primary)]">
                        {q.prompt}
                      </p>

                      <ul className="space-y-1.5 text-xs">
                        {q.options.map((opt) => {
                          const isChosen = opt.id === q.selectedOptionId;
                          const isRight = opt.is_correct;
                          return (
                            <li
                              key={opt.id}
                              className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 ${
                                isRight
                                  ? "border-[var(--status-success)]/45 bg-[var(--status-success-soft)]/50 text-[var(--text-primary)]"
                                  : isChosen
                                    ? "border-[var(--status-danger)]/45 bg-[var(--status-danger-soft)]/40 text-[var(--text-primary)]"
                                    : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 text-[var(--text-muted)]"
                              }`}
                            >
                              <span className="font-mono font-bold">{opt.label}.</span>
                              <span className="flex-1">{opt.option_text}</span>
                              {isRight ? (
                                <Badge variant="success">Gabarito</Badge>
                              ) : isChosen ? (
                                <Badge variant="danger">Sua resposta</Badge>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>

                      {q.explanation ? (
                        <div className="rounded-lg border border-[var(--border-accent)] bg-[var(--accent-primary-soft)]/40 p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                          <strong className="font-semibold text-[var(--accent-cyan)]">
                            Explicação técnica:{" "}
                          </strong>
                          {q.explanation}
                        </div>
                      ) : null}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
