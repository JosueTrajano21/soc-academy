"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  FlaskConical,
  History,
  ListChecks,
  Lock,
  Monitor,
  Paperclip,
  Send,
  ShieldCheck,
  Target,
  Trash2,
  Upload,
  Wrench,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DIFFICULTY_META,
  TopicStatusBadge,
} from "@/features/roadmaps/components/status-badge";
import { SafeMarkdownRenderer } from "@/features/study/components/safe-markdown-renderer";
import {
  reviewActivitySubmissionAction,
  submitActivityAction,
} from "@/features/assessments/actions";
import {
  formatFileSize,
  MAX_EVIDENCE_FILES_PER_SUBMISSION,
} from "@/features/assessments/domain/evidence";
import {
  SUBMISSION_STATUS_META,
  type ActivityEvidenceFile,
  type ActivityLabViewModel,
} from "@/features/assessments/domain/types";

interface ActivityLabWorkspaceProps {
  vm: ActivityLabViewModel;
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

export function ActivityLabWorkspace({ vm }: ActivityLabWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [openingPath, setOpeningPath] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const [responseMarkdown, setResponseMarkdown] = useState("");
  const [checkedCriteria, setCheckedCriteria] = useState<string[]>([]);
  const [uploadedEvidences, setUploadedEvidences] = useState<ActivityEvidenceFile[]>(
    [],
  );

  const [reviewFeedbackText, setReviewFeedbackText] = useState("");

  const { topicVm, activity, submissions, hasApprovedSubmission, canSubmitNew } = vm;
  const { topic, status, pendingPrerequisites } = topicVm;
  const isLocked = status === "locked";
  const diffMeta = DIFFICULTY_META[activity.difficulty];
  const roadmapQuery = `?roadmap=${encodeURIComponent(vm.roadmapSlug)}`;

  const latestSubmission = submissions[0] ?? null;
  const latestAwaitingReview =
    !isLocked &&
    latestSubmission !== null &&
    (latestSubmission.status === "submitted" ||
      latestSubmission.status === "under_review");

  const toggleCriterion = (criterion: string) => {
    setCheckedCriteria((prev) =>
      prev.includes(criterion)
        ? prev.filter((item) => item !== criterion)
        : [...prev, criterion],
    );
  };

  const handleUploadEvidence = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (uploadedEvidences.length >= MAX_EVIDENCE_FILES_PER_SUBMISSION) {
      setFeedback({
        variant: "error",
        text: `Limite máximo de ${MAX_EVIDENCE_FILES_PER_SUBMISSION} arquivos de evidência por entrega.`,
      });
      return;
    }

    setFeedback(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("activityId", activity.id);
      formData.append("file", file);

      const res = await fetch("/api/evidences", {
        method: "POST",
        credentials: "same-origin",
        body: formData,
      });

      const body = (await res.json()) as {
        evidence?: ActivityEvidenceFile;
        error?: string;
      };

      if (!res.ok || !body.evidence) {
        setFeedback({
          variant: "error",
          text: body.error ?? "Não foi possível enviar o arquivo de evidência.",
        });
        return;
      }

      setUploadedEvidences((prev) => [...prev, body.evidence!]);
      setFeedback({
        variant: "success",
        text: `Evidência "${body.evidence.fileName}" armazenada no Storage privado.`,
      });
    } catch {
      setFeedback({
        variant: "error",
        text: "Erro de rede ao enviar a evidência para o servidor.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleOpenEvidence = async (path: string) => {
    setOpeningPath(path);
    setFeedback(null);
    try {
      const res = await fetch("/api/evidences/signed-url", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path }),
      });
      const body = (await res.json()) as { signedUrl?: string; error?: string };
      if (!res.ok || !body.signedUrl) {
        setFeedback({
          variant: "error",
          text: body.error ?? "Não foi possível gerar link temporário da evidência.",
        });
        return;
      }
      window.open(body.signedUrl, "_blank", "noopener,noreferrer");
    } catch {
      setFeedback({
        variant: "error",
        text: "Falha ao solicitar URL assinada da evidência privada.",
      });
    } finally {
      setOpeningPath(null);
    }
  };

  const handleSubmitLab = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await submitActivityAction({
        roadmapId: vm.roadmapId,
        activityId: activity.id,
        responseMarkdown,
        checklistConfirmations: checkedCriteria,
        evidenceFiles: uploadedEvidences,
      });
      setFeedback({ variant: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setResponseMarkdown("");
        setCheckedCriteria([]);
        setUploadedEvidences([]);
        router.refresh();
      }
    });
  };

  const handleReviewSubmission = (decision: "approved" | "revision_requested") => {
    if (!latestSubmission) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await reviewActivitySubmissionAction({
        roadmapId: vm.roadmapId,
        submissionId: latestSubmission.id,
        decision,
        evaluatorFeedback: reviewFeedbackText,
      });
      setFeedback({ variant: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setReviewFeedbackText("");
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Navegação superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Navegação estrutural do laboratório"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]"
        >
          <Link
            href="/avaliacoes"
            className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-cyan)]"
          >
            Avaliações e Laboratórios
          </Link>
          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          <Link
            href={`/estudos/${encodeURIComponent(topic.slug)}${roadmapQuery}`}
            className="font-mono text-[var(--accent-cyan)] hover:text-[var(--accent-primary)]"
          >
            {topic.code}
          </Link>
          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          <span className="font-medium text-[var(--text-primary)]">
            Laboratório Prático
          </span>
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/estudos/${encodeURIComponent(topic.slug)}${roadmapQuery}`}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Lições de {topic.code}</span>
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

      {/* Cabeçalho do Laboratório */}
      <Card className="border-[var(--border-accent)] p-5 sm:p-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent" className="font-mono">
              {topicVm.moduleCode} · {topic.code}
            </Badge>
            <TopicStatusBadge status={status} />
            <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
            {activity.is_mandatory ? (
              <Badge variant="default">Atividade obrigatória</Badge>
            ) : null}
            {hasApprovedSubmission ? (
              <Badge variant="success">Entrega aprovada</Badge>
            ) : null}
          </div>

          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            {activity.title}
          </h1>

          <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
            {activity.description}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[var(--text-muted)]">
            {activity.estimated_minutes ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                />
                <span>Duração estimada: ~{activity.estimated_minutes} min</span>
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <FlaskConical
                aria-hidden="true"
                className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
              />
              <span>{activity.procedure_steps.length} etapas orientadas</span>
            </span>
            <span>{submissions.length} submissão(ões) registrada(s)</span>
          </div>
        </div>
      </Card>

      {isLocked && pendingPrerequisites.length > 0 ? (
        <Alert variant="warning" title="Laboratório bloqueado por pré-requisitos">
          Conclua{" "}
          <strong className="font-mono">
            {pendingPrerequisites.map((p) => p.code).join(", ")}
          </strong>{" "}
          no Roadmap para habilitar o upload de evidências e a entrega deste
          laboratório. Você pode consultar o roteiro completo em modo somente leitura.
        </Alert>
      ) : null}

      {feedback ? <Alert variant={feedback.variant}>{feedback.text}</Alert> : null}

      {/* Layout de 2 colunas: Roteiro + Entrega à esquerda | Contexto, Ferramentas, Critérios e Histórico à direita */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
        <div className="min-w-0 space-y-5">
          {/* 1. Contextualização e Cenário */}
          {activity.scenario ? (
            <Card className="p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                1. Contextualização e Cenário
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {activity.scenario}
              </p>
            </Card>
          ) : null}

          {/* 2. Procedimento Orientado por Etapas */}
          {activity.procedure_steps.length > 0 ? (
            <Card className="p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                2. Procedimento Orientado por Etapas
              </h2>
              <ol className="mt-3 space-y-3">
                {activity.procedure_steps.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 text-sm leading-relaxed text-[var(--text-secondary)]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border-accent)] bg-[var(--accent-primary-soft)] font-mono text-xs font-bold text-[var(--accent-cyan)]">
                      {idx + 1}
                    </span>
                    <span className="text-[var(--text-primary)]">{step}</span>
                  </li>
                ))}
              </ol>
            </Card>
          ) : null}

          {/* 3. Desafio Proposto */}
          {activity.challenge_prompt ? (
            <Card className="border-[var(--border-accent)] bg-[var(--accent-primary-soft)]/30 p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                3. Desafio Técnico Proposto
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">
                {activity.challenge_prompt}
              </p>
            </Card>
          ) : null}

          {/* 4. Revisão e Aprovação da Última Entrega (quando pendente de avaliação) */}
          {latestAwaitingReview && latestSubmission ? (
            <Card className="border-[var(--status-warning)]/45 p-5">
              <CardHeader className="p-0 pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck
                    aria-hidden="true"
                    className="h-4 w-4 text-[var(--status-warning)]"
                  />
                  <span>
                    Avaliação da Entrega #{latestSubmission.submission_number}
                  </span>
                </CardTitle>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Confira sua entrega abaixo contra os critérios oficiais do
                  laboratório. Aprovar a entrega marca o critério prático como concluído
                  e atualiza o Roadmap automaticamente.
                </p>
              </CardHeader>

              <div className="space-y-3 pt-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="evaluator-feedback"
                    className="block text-xs font-medium text-[var(--text-primary)]"
                  >
                    Feedback técnico da avaliação (mínimo 10 caracteres)
                  </label>
                  <textarea
                    id="evaluator-feedback"
                    rows={3}
                    value={reviewFeedbackText}
                    onChange={(e) => setReviewFeedbackText(e.target.value)}
                    placeholder="Ex.: Todos os comandos somente leitura foram documentados, o Event ID 4688 foi correlacionado corretamente em UTC e a recomendação técnica atende aos critérios."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleReviewSubmission("approved")}
                  >
                    <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Aprovar entrega prática</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleReviewSubmission("revision_requested")}
                  >
                    <span>Solicitar revisão</span>
                  </Button>
                </div>
              </div>
            </Card>
          ) : null}

          {/* 5. Formulário de Entrega e Upload Privado de Evidências */}
          <Card className="border-[var(--border-strong)] p-5">
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {submissions.length > 0
                    ? `Registrar Nova Submissão (#${submissions.length + 1})`
                    : "Registrar Entrega do Laboratório"}
                </h2>
                {activity.submission_instructions ? (
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {activity.submission_instructions}
                  </p>
                ) : null}
              </div>

              {!canSubmitNew ? (
                <Alert variant="info">
                  {isLocked
                    ? "Conclua os pré-requisitos pendentes no Roadmap para liberar o envio de entregas."
                    : "Esta atividade não permite novas submissões após o envio inicial."}
                </Alert>
              ) : (
                <form onSubmit={handleSubmitLab} className="space-y-4">
                  {/* Resposta descritiva */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="lab-response"
                      className="block text-xs font-medium text-[var(--text-primary)]"
                    >
                      Relatório técnico e respostas (Markdown suportado · mínimo 40
                      caracteres)
                    </label>
                    <textarea
                      id="lab-response"
                      rows={8}
                      required
                      minLength={40}
                      value={responseMarkdown}
                      onChange={(e) => setResponseMarkdown(e.target.value)}
                      placeholder="Documente os resultados coletados em cada etapa, as evidências observadas e sua resposta fundamentada ao desafio proposto..."
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
                    />
                  </div>

                  {/* Checklist dos critérios de avaliação */}
                  {activity.evaluation_criteria.length > 0 ? (
                    <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                        <ListChecks
                          aria-hidden="true"
                          className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                        />
                        <span>Auto-verificação dos critérios de avaliação</span>
                      </p>
                      <div className="space-y-2">
                        {activity.evaluation_criteria.map((criterion, idx) => (
                          <label
                            key={idx}
                            className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--text-secondary)]"
                          >
                            <input
                              type="checkbox"
                              checked={checkedCriteria.includes(criterion)}
                              onChange={() => toggleCriterion(criterion)}
                              className="mt-0.5 h-3.5 w-3.5 rounded border-[var(--border-strong)] accent-[var(--accent-primary)]"
                            />
                            <span>{criterion}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {/* Upload seguro de evidências para Storage Privado */}
                  <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                          <Paperclip
                            aria-hidden="true"
                            className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                          />
                          <span>
                            Evidências em Storage Privado ({uploadedEvidences.length}/
                            {MAX_EVIDENCE_FILES_PER_SUBMISSION})
                          </span>
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Permitidos: PNG, JPG, WEBP, PDF, TXT, MD ou JSON (máx. 5 MB
                          por arquivo). Acesso estritamente privado à sua conta.
                        </p>
                      </div>

                      <label
                        className={`${buttonClasses({ variant: "secondary", size: "sm" })} cursor-pointer`}
                      >
                        <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>{uploading ? "Enviando..." : "Anexar arquivo"}</span>
                        <input
                          type="file"
                          disabled={
                            uploading ||
                            uploadedEvidences.length >=
                              MAX_EVIDENCE_FILES_PER_SUBMISSION
                          }
                          accept=".png,.jpg,.jpeg,.webp,.pdf,.txt,.md,.json"
                          onChange={handleUploadEvidence}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    {uploadedEvidences.length > 0 ? (
                      <ul className="space-y-1.5 pt-1">
                        {uploadedEvidences.map((file) => (
                          <li
                            key={file.path}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <FileText
                                aria-hidden="true"
                                className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cyan)]"
                              />
                              <span className="truncate font-medium text-[var(--text-primary)]">
                                {file.fileName}
                              </span>
                              <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)]">
                                {formatFileSize(file.sizeBytes)}
                              </span>
                            </div>

                            <button
                              type="button"
                              aria-label={`Remover anexo ${file.fileName}`}
                              onClick={() =>
                                setUploadedEvidences((prev) =>
                                  prev.filter((item) => item.path !== file.path),
                                )
                              }
                              className="text-[var(--text-muted)] hover:text-[var(--status-danger)]"
                            >
                              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={isPending || uploading}
                    >
                      <Send aria-hidden="true" className="h-4 w-4" />
                      <span>
                        {isPending
                          ? "Registrando entrega..."
                          : "Enviar entrega do laboratório"}
                      </span>
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </Card>

          {/* 6. Histórico Completo de Submissões */}
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <History aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Histórico de Entregas ({submissions.length})</span>
            </h2>

            {submissions.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Nenhuma entrega registrada para este laboratório até o momento.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {submissions.map((sub) => {
                  const statusMeta = SUBMISSION_STATUS_META[sub.status];
                  return (
                    <div
                      key={sub.id}
                      className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="accent" className="font-mono">
                            Entrega #{sub.submission_number}
                          </Badge>
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </div>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          Enviada em {formatDateTime(sub.submitted_at)}
                        </span>
                      </div>

                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                        <SafeMarkdownRenderer markdown={sub.response_markdown} />
                      </div>

                      {sub.evidence_files.length > 0 ? (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            Evidências privadas anexadas ({sub.evidence_files.length})
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {sub.evidence_files.map((file) => (
                              <button
                                key={file.path}
                                type="button"
                                disabled={openingPath === file.path}
                                onClick={() => handleOpenEvidence(file.path)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--accent-cyan)] transition-colors hover:border-[var(--border-accent)]"
                              >
                                <Lock aria-hidden="true" className="h-3 w-3" />
                                <span>{file.fileName}</span>
                                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                  ({formatFileSize(file.sizeBytes)})
                                </span>
                                <ExternalLink aria-hidden="true" className="h-3 w-3" />
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {sub.evaluator_feedback ? (
                        <div className="rounded-lg border border-[var(--border-accent)] bg-[var(--accent-primary-soft)]/35 p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                          <strong className="font-semibold text-[var(--text-primary)]">
                            Feedback da avaliação ({formatDateTime(sub.reviewed_at)}
                            ):{" "}
                          </strong>
                          {sub.evaluator_feedback}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Coluna lateral direita: Objetivos, Pré-requisitos, Ferramentas, Ambiente e Evidências */}
        <aside
          aria-label="Especificações e critérios do laboratório"
          className="min-w-0 space-y-4 xl:sticky xl:top-20"
        >
          {activity.learning_objectives.length > 0 ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                  <Target
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <span>Objetivos</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {activity.learning_objectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2
                        aria-hidden="true"
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-cyan)]"
                      />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                <Monitor
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                />
                <span>Ambiente Externo e Ferramentas</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              {activity.environment_notes ? (
                <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-2.5">
                  {activity.environment_notes}
                </p>
              ) : null}

              {activity.tools_required.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <Wrench aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Ferramentas</span>
                  </p>
                  <ul className="list-disc space-y-1 pl-4">
                    {activity.tools_required.map((tool, idx) => (
                      <li key={idx}>{tool}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {activity.prerequisites_notes.length > 0 ? (
                <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                  <p className="font-semibold text-[var(--text-primary)]">
                    Pré-requisitos
                  </p>
                  <ul className="list-disc space-y-1 pl-4">
                    {activity.prerequisites_notes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {activity.required_evidences.length > 0 ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                  <Paperclip
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <span>Evidências Esperadas</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {activity.required_evidences.map((ev, idx) => (
                    <li key={idx}>{ev}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
