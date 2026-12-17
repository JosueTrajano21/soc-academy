"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  KeyRound,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  manualUnlockTopicAction,
  startTopicAction,
  toggleTheoryCompletionAction,
} from "@/features/roadmaps/actions";
import type { TopicViewModel } from "@/features/roadmaps/domain/types";
import type { TopicLessonProgressSummary } from "@/features/study/domain/types";
import { describeLessonCompletionState } from "@/features/study/domain/lessons";
import { ProgressBar } from "@/components/ui/progress-bar";
import {
  DIFFICULTY_META,
  formatEstimatedDuration,
  TopicStatusBadge,
} from "./status-badge";

interface TopicDetailPanelProps {
  roadmapId: string;
  roadmapSlug?: string;
  topicVm: TopicViewModel;
  hasPublishedContent?: boolean;
  lessonProgress?: TopicLessonProgressSummary;
  onSelectTopic: (topicId: string) => void;
  onClose?: () => void;
  onMutated: () => void;
}

export function TopicDetailPanel({
  roadmapId,
  roadmapSlug,
  topicVm,
  hasPublishedContent = false,
  lessonProgress,
  onSelectTopic,
  onClose,
  onMutated,
}: TopicDetailPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error" | "info";
    text: string;
  } | null>(null);
  const [showUnlockForm, setShowUnlockForm] = useState(false);
  const [unlockReason, setUnlockReason] = useState("");

  const {
    topic,
    progress,
    status,
    prerequisites,
    pendingPrerequisites,
    dependents,
    criteria,
  } = topicVm;
  const difficultyMeta = DIFFICULTY_META[topic.difficulty];

  const handleStartTopic = () => {
    setFeedback(null);
    startTransition(async () => {
      const result = await startTopicAction({ roadmapId, topicId: topic.id });
      setFeedback({
        variant: result.ok ? "success" : "error",
        text: result.message,
      });
      if (result.ok) {
        onMutated();
      }
    });
  };

  const handleToggleTheory = (completed: boolean) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleTheoryCompletionAction({
        roadmapId,
        topicId: topic.id,
        completed,
      });
      setFeedback({
        variant: result.ok ? "success" : "error",
        text: result.message,
      });
      if (result.ok) {
        onMutated();
      }
    });
  };

  const handleManualUnlock = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const result = await manualUnlockTopicAction({
        roadmapId,
        topicId: topic.id,
        reason: unlockReason,
      });
      setFeedback({
        variant: result.ok ? "success" : "error",
        text: result.message,
      });
      if (result.ok) {
        setUnlockReason("");
        setShowUnlockForm(false);
        onMutated();
      }
    });
  };

  return (
    <Card
      aria-label={`Detalhes do tópico ${topic.code}`}
      className="border-[var(--border-strong)] bg-[var(--bg-surface)]"
    >
      <CardHeader className="items-start border-b border-[var(--border-subtle)] pb-4">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" className="font-mono">
              {topicVm.moduleCode} · {topic.code}
            </Badge>
            <TopicStatusBadge status={status} />
            <Badge variant={difficultyMeta.variant}>{difficultyMeta.label}</Badge>
            <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
              <Clock aria-hidden="true" className="h-3.5 w-3.5" />
              {formatEstimatedDuration(topic.estimated_minutes)}
            </span>
          </div>
          <CardTitle className="text-base leading-snug">{topic.title}</CardTitle>
          <p className="text-xs text-[var(--text-muted)]">{topicVm.moduleTitle}</p>
        </div>

        {onClose ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Fechar painel de detalhes do tópico"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </Button>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-5 pt-4">
        {feedback ? <Alert variant={feedback.variant}>{feedback.text}</Alert> : null}

        {/* Acesso direto à página de estudo do tópico (modular ou em preparação) */}
        <div className="space-y-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {lessonProgress && lessonProgress.totalLessons > 0
                  ? `Curso modular (${lessonProgress.totalLessons} lições)`
                  : hasPublishedContent
                    ? "Material de estudo publicado"
                    : "Conteúdo editorial em preparação"}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {lessonProgress && lessonProgress.totalLessons > 0
                  ? describeLessonCompletionState(
                      lessonProgress,
                      criteria.theoryCompleted,
                    ).label
                  : hasPublishedContent
                    ? "Acesse a leitura completa, comandos e referências oficiais."
                    : "Este tópico ainda não possui conteúdo publicado."}
              </p>
            </div>
            <Link
              href={
                roadmapSlug
                  ? `/estudos/${encodeURIComponent(topic.slug)}?roadmap=${encodeURIComponent(roadmapSlug)}`
                  : `/estudos/${encodeURIComponent(topic.slug)}`
              }
              className={buttonClasses({
                variant: hasPublishedContent ? "primary" : "secondary",
                size: "sm",
              })}
            >
              <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
              <span>
                {hasPublishedContent
                  ? status === "locked"
                    ? "Ver sumário"
                    : lessonProgress &&
                        lessonProgress.completedLessons > 0 &&
                        !lessonProgress.allLessonsCompleted
                      ? "Continuar curso"
                      : "Estudar tópico"
                  : "Abrir página"}
              </span>
            </Link>
          </div>

          {lessonProgress && lessonProgress.totalLessons > 0 ? (
            <ProgressBar
              value={lessonProgress.progressPercent}
              label={`Progresso nas lições de ${topic.code}`}
            />
          ) : null}
        </div>

        {topic.objective ? (
          <section className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Objetivo de aprendizagem
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {topic.objective}
            </p>
          </section>
        ) : null}

        {topic.description ? (
          <section className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Escopo técnico
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {topic.description}
            </p>
          </section>
        ) : null}

        {/* Critérios de conclusão */}
        <section className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Critérios obrigatórios de conclusão
            </h3>
            {topicVm.isCompleteByCriteria ? (
              <Badge variant="success">Atendidos</Badge>
            ) : (
              <Badge variant="muted">Pendentes</Badge>
            )}
          </div>

          <ul className="space-y-2 text-xs">
            <li className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                {criteria.theoryCompleted ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="h-4 w-4 text-[var(--status-success)]"
                  />
                ) : (
                  <Circle
                    aria-hidden="true"
                    className="h-4 w-4 text-[var(--text-muted)]"
                  />
                )}
                <span>Estudo teórico</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {!criteria.requireTheory
                  ? "Opcional"
                  : criteria.theoryCompleted
                    ? "Concluído"
                    : "Obrigatório"}
              </span>
            </li>

            <li className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                {criteria.activityCompleted ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="h-4 w-4 text-[var(--status-success)]"
                  />
                ) : (
                  <Circle
                    aria-hidden="true"
                    className="h-4 w-4 text-[var(--text-muted)]"
                  />
                )}
                <span>Atividade prática / laboratório</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {!criteria.requireActivity
                  ? "Opcional"
                  : criteria.activityCompleted
                    ? "Aprovada"
                    : "Obrigatória"}
              </span>
            </li>

            <li className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                {criteria.assessmentPassed ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="h-4 w-4 text-[var(--status-success)]"
                  />
                ) : (
                  <Circle
                    aria-hidden="true"
                    className="h-4 w-4 text-[var(--text-muted)]"
                  />
                )}
                <span>Avaliação verificada</span>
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

          {criteria.requireActivity || criteria.requireAssessment ? (
            <div className="border-t border-[var(--border-subtle)] pt-2">
              <Link
                href="/avaliacoes"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-cyan)] hover:text-[var(--accent-primary)]"
              >
                <span>Abrir central de Avaliações e Laboratórios</span>
                <ArrowRight aria-hidden="true" className="h-3 w-3" />
              </Link>
            </div>
          ) : null}
        </section>

        {/* Ações de progressão */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Acompanhamento do tópico
          </h3>

          {status === "locked" ? (
            <div className="space-y-3">
              <Alert variant="warning" title="Tópico bloqueado por pré-requisitos">
                Conclua{" "}
                {pendingPrerequisites.length === 1
                  ? `o tópico ${pendingPrerequisites[0]!.code}`
                  : `os ${pendingPrerequisites.length} pré-requisitos pendentes`}{" "}
                para desbloquear este estudo automaticamente.
              </Alert>

              {!showUnlockForm ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowUnlockForm(true)}
                  disabled={isPending}
                >
                  <KeyRound aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Solicitar liberação manual justificada</span>
                </Button>
              ) : (
                <form
                  onSubmit={handleManualUnlock}
                  className="space-y-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] p-3.5"
                >
                  <label
                    htmlFor={`unlock-reason-${topic.id}`}
                    className="block text-xs font-medium text-[var(--text-primary)]"
                  >
                    Justificativa obrigatória para liberação manual (mín. 10 caracteres)
                  </label>
                  <textarea
                    id={`unlock-reason-${topic.id}`}
                    value={unlockReason}
                    onChange={(e) => setUnlockReason(e.target.value)}
                    rows={3}
                    required
                    minLength={10}
                    maxLength={500}
                    placeholder="Ex.: Experiência prévia comprovada em administração de Active Directory no ambiente profissional."
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Esta ação fica registrada com usuário, data e justificativa na
                    trilha de auditoria do tópico.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit" size="sm" disabled={isPending}>
                      <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>Confirmar liberação manual</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowUnlockForm(false);
                        setUnlockReason("");
                      }}
                      disabled={isPending}
                    >
                      Cancelar
                    </Button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {status === "awaiting_assessment" ? (
                <Alert variant="warning" title="Aguardando avaliação obrigatória">
                  O estudo teórico já foi concluído. A conclusão definitiva deste tópico
                  será liberada após aprovação nos critérios obrigatórios em{" "}
                  <Link
                    href="/avaliacoes"
                    className="font-medium text-[var(--accent-cyan)] underline-offset-2 hover:underline"
                  >
                    Avaliações e Laboratórios
                  </Link>
                  .
                </Alert>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                {topicVm.canStart ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleStartTopic}
                    disabled={isPending}
                  >
                    <Play aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Iniciar estudo</span>
                  </Button>
                ) : null}

                {!criteria.theoryCompleted ? (
                  <Button
                    variant={topicVm.canStart ? "secondary" : "primary"}
                    size="sm"
                    onClick={() => handleToggleTheory(true)}
                    disabled={isPending}
                  >
                    <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Concluir estudo teórico</span>
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleToggleTheory(false)}
                    disabled={isPending}
                  >
                    <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Reabrir estudo teórico</span>
                  </Button>
                )}
              </div>

              <p className="text-[11px] text-[var(--text-muted)]">
                Laboratórios práticos e avaliações obrigatórias serão integrados na Fase
                7.
              </p>
            </div>
          )}
        </section>

        {/* Pré-requisitos */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Pré-requisitos ({prerequisites.length})
          </h3>

          {prerequisites.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              Nenhum pré-requisito. Este é um tópico de entrada da trilha.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {prerequisites.map((prereq) => (
                <li key={prereq.dependencyId}>
                  <button
                    type="button"
                    onClick={() => onSelectTopic(prereq.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      <span className="mr-1.5 font-mono text-[var(--accent-cyan)]">
                        {prereq.code}
                      </span>
                      <span className="text-[var(--text-primary)]">{prereq.title}</span>
                    </span>
                    <Badge variant={prereq.met ? "success" : "muted"}>
                      {prereq.met ? "Concluído" : "Pendente"}
                    </Badge>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Dependentes */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Desbloqueia ({dependents.length})
          </h3>

          {dependents.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              Nenhum tópico depende diretamente deste tópico.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {dependents.map((dep) => (
                <li key={dep.id}>
                  <button
                    type="button"
                    onClick={() => onSelectTopic(dep.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      <span className="mr-1.5 font-mono text-[var(--accent-cyan)]">
                        {dep.code}
                      </span>
                      <span className="text-[var(--text-primary)]">{dep.title}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                      <ArrowRight aria-hidden="true" className="h-3 w-3" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Trilha de auditoria de liberação manual */}
        {progress.manual_unlock_audit.length > 0 ? (
          <section className="space-y-2 rounded-lg border border-[var(--status-warning)]/30 bg-[var(--status-warning-soft)] p-3">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--status-warning)]">
              <Lock aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Auditoria de liberação manual</span>
            </h3>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
              {progress.manual_unlock_audit.map((entry, idx) => (
                <li key={`${entry.unlockedAt}-${idx}`} className="space-y-0.5">
                  <p className="text-[var(--text-primary)]">{entry.reason}</p>
                  <p className="font-mono text-[10px] text-[var(--text-muted)]">
                    Registrado em {new Date(entry.unlockedAt).toLocaleString("pt-BR")}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </CardContent>
    </Card>
  );
}
