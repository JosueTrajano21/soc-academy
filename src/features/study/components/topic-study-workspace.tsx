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
  ChevronRight,
  Circle,
  Clock,
  ExternalLink,
  FileEdit,
  Library,
  List,
  Lock,
  Map,
  Play,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  startTopicAction,
  toggleTheoryCompletionAction,
} from "@/features/roadmaps/actions";
import {
  DIFFICULTY_META,
  formatEstimatedDuration,
  TopicStatusBadge,
} from "@/features/roadmaps/components/status-badge";
import {
  MATERIAL_TYPE_LABELS,
  RELATION_ROLE_LABELS,
  type TopicStudyViewModel,
} from "@/features/study/domain/types";
import { SafeMarkdownRenderer } from "./safe-markdown-renderer";
import { TopicContentEditor } from "./topic-content-editor";
import { CourseOverviewView } from "./course-overview-view";

interface TopicStudyWorkspaceProps {
  study: TopicStudyViewModel;
}

export function TopicStudyWorkspace({ study }: TopicStudyWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editorMode, setEditorMode] = useState(false);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const { topicVm, content, isPublished, toc, lessons, linkedResources } = study;
  const hasModularLessons = lessons.length > 0;
  const { topic, status, criteria, prerequisites, pendingPrerequisites, dependents } =
    topicVm;
  const diffMeta = DIFFICULTY_META[topic.difficulty];

  const primaryReferences = linkedResources.filter(
    (item) =>
      item.relationRole === "primary_reference" || item.relationRole === "official_doc",
  );
  const complementaryResources = linkedResources.filter(
    (item) =>
      item.relationRole === "complementary" || item.relationRole === "practice_lab",
  );

  const handleStartTopic = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await startTopicAction({
        roadmapId: study.roadmapId,
        topicId: topic.id,
      });
      setFeedback({ variant: res.ok ? "success" : "error", text: res.message });
      if (res.ok) router.refresh();
    });
  };

  const handleToggleTheory = (completed: boolean) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleTheoryCompletionAction({
        roadmapId: study.roadmapId,
        topicId: topic.id,
        completed,
      });
      setFeedback({ variant: res.ok ? "success" : "error", text: res.message });
      if (res.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      {/* Navegação superior / Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Navegação estrutural do tópico"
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
          <span className="font-mono text-[var(--accent-cyan)]">
            {topicVm.moduleCode}
          </span>
          <span className="hidden sm:inline">{topicVm.moduleTitle}</span>
          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          <span className="font-mono font-medium text-[var(--text-primary)]">
            {topic.code}
          </span>
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/roadmap?slug=${encodeURIComponent(study.roadmapSlug)}&topic=${encodeURIComponent(topic.slug)}`}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Voltar ao Roadmap</span>
          </Link>

          <Button
            variant={editorMode ? "primary" : "outline"}
            size="sm"
            onClick={() => setEditorMode((prev) => !prev)}
          >
            {editorMode ? (
              <>
                <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Modo Leitura</span>
              </>
            ) : (
              <>
                <FileEdit aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Editar Conteúdo</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Cabeçalho editorial do tópico (omitido na Visão Geral modular pois ela possui seu próprio hero dedicado) */}
      {!hasModularLessons || editorMode ? (
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent" className="font-mono">
                  {topicVm.moduleCode} · Tópico {topic.code}
                </Badge>
                <TopicStatusBadge status={status} />
                <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
                {isPublished && content ? (
                  <Badge variant="success">Publicado · v{content.version}</Badge>
                ) : (
                  <Badge variant="muted">Conteúdo em preparação</Badge>
                )}
              </div>

              <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                {topic.title}
              </h1>

              <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {content?.summary || topic.description || topic.objective}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <span>
                    Carga do tópico: {formatEstimatedDuration(topic.estimated_minutes)}
                  </span>
                </span>
                {isPublished && content?.estimated_read_minutes ? (
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen
                      aria-hidden="true"
                      className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                    />
                    <span>Leitura estimada: ~{content.estimated_read_minutes} min</span>
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <Library
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <span>{linkedResources.length} referência(s) vinculada(s)</span>
                </span>
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      {feedback ? <Alert variant={feedback.variant}>{feedback.text}</Alert> : null}

      {/* Modo Editor (separado da experiência de leitura) */}
      {editorMode ? (
        <TopicContentEditor
          key={content?.id ?? topic.id}
          topicId={topic.id}
          topicCode={topic.code}
          topicTitle={topic.title}
          content={content}
          onSaved={() => {
            setEditorMode(false);
            router.refresh();
          }}
        />
      ) : hasModularLessons ? (
        <CourseOverviewView
          study={study}
          isPending={isPending}
          onToggleTheory={handleToggleTheory}
        />
      ) : !isPublished || !content ? (
        /* Estado honesto quando o conteúdo ainda está em preparação */
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Card>
            <CardContent className="space-y-6 py-8">
              <EmptyState
                icon={<BookOpen aria-hidden="true" className="h-5 w-5" />}
                title="Conteúdo editorial em preparação"
                description="Este tópico faz parte do currículo oficial da SOC Academy, mas seu material teórico aprofundado ainda está em produção editorial. Nenhum texto provisório ou genérico foi inserido."
                action={
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {study.pilotTopicSlug ? (
                      <Link
                        href={`/estudos/${encodeURIComponent(study.pilotTopicSlug)}`}
                        className={buttonClasses({ variant: "primary", size: "sm" })}
                      >
                        <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>
                          Estudar tópico publicado
                          {study.pilotTopicCode ? ` (${study.pilotTopicCode})` : ""}
                        </span>
                      </Link>
                    ) : null}
                    <Link
                      href="/roadmap"
                      className={buttonClasses({ variant: "secondary", size: "sm" })}
                    >
                      <span>Voltar ao Roadmap</span>
                    </Link>
                  </div>
                }
              />

              {topic.objective ? (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Objetivo previsto no currículo oficial
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                    {topic.objective}
                  </p>
                </div>
              ) : null}

              {linkedResources.length > 0 ? (
                <section className="space-y-3">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Referências já catalogadas na Biblioteca para este tópico (
                    {linkedResources.length})
                  </h2>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {linkedResources.map((item) => (
                      <a
                        key={item.linkId}
                        href={item.resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 transition-colors hover:border-[var(--border-accent)]"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-xs font-semibold text-[var(--text-primary)]">
                            {item.resource.title}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {item.resource.institution} ·{" "}
                            {MATERIAL_TYPE_LABELS[item.resource.material_type]}
                          </p>
                        </div>
                        <ExternalLink
                          aria-hidden="true"
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                        />
                      </a>
                    ))}
                  </div>
                </section>
              ) : null}
            </CardContent>
          </Card>

          <StudyContextSidebar
            study={study}
            isPending={isPending}
            onStart={handleStartTopic}
            onToggleTheory={handleToggleTheory}
          />
        </div>
      ) : (
        /* Experiência completa de leitura editorial (3 colunas no desktop) */
        <div className="grid items-start gap-6 xl:grid-cols-[224px_minmax(0,1fr)_280px]">
          {/* Índice de Conteúdo — Desktop sticky + Mobile colapsável */}
          <aside
            aria-label="Índice do conteúdo"
            className="min-w-0 xl:sticky xl:top-20"
          >
            <Card className="overflow-hidden">
              <button
                type="button"
                onClick={() => setMobileTocOpen((prev) => !prev)}
                aria-expanded={mobileTocOpen}
                className="flex w-full items-center justify-between px-4 py-3 text-left xl:pointer-events-none"
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  <List
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                  />
                  <span>Índice ({toc.length})</span>
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 text-[var(--text-muted)] transition-transform xl:hidden ${
                    mobileTocOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <nav
                aria-label="Seções do tópico"
                className={`border-t border-[var(--border-subtle)] px-2.5 py-2.5 ${
                  mobileTocOpen ? "block" : "hidden xl:block"
                }`}
              >
                <ul className="space-y-0.5 text-xs">
                  {content.learning_objectives.length > 0 ? (
                    <li>
                      <a
                        href="#objetivos-de-aprendizagem"
                        className="block rounded-md px-2 py-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                      >
                        Objetivos de aprendizagem
                      </a>
                    </li>
                  ) : null}

                  {toc.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className={`block rounded-md px-2 py-1.5 leading-snug text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] ${
                          item.level === 3
                            ? "pl-4 text-[11px] text-[var(--text-muted)]"
                            : ""
                        }`}
                      >
                        {item.text}
                      </a>
                    </li>
                  ))}

                  {content.key_takeaways.length > 0 ? (
                    <li>
                      <a
                        href="#resumo-conceitos"
                        className="block rounded-md px-2 py-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                      >
                        Resumo dos conceitos
                      </a>
                    </li>
                  ) : null}

                  <li>
                    <a
                      href="#referencias-biblioteca"
                      className="block rounded-md px-2 py-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                    >
                      Referências e Biblioteca
                    </a>
                  </li>

                  <li>
                    <a
                      href="#conclusao-estudo"
                      className="block rounded-md px-2 py-1.5 font-medium text-[var(--accent-cyan)] transition-colors hover:bg-[var(--bg-surface-hover)]"
                    >
                      Registrar estudo teórico
                    </a>
                  </li>
                </ul>
              </nav>
            </Card>
          </aside>

          {/* Área principal de leitura confortável */}
          <article className="min-w-0 space-y-6">
            {/* Objetivos de Aprendizagem */}
            {content.learning_objectives.length > 0 ? (
              <Card
                id="objetivos-de-aprendizagem"
                className="scroll-mt-24 border-[var(--border-accent)]"
              >
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Target
                      aria-hidden="true"
                      className="h-4 w-4 text-[var(--accent-cyan)]"
                    />
                    <span>Objetivos de Aprendizagem</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {content.learning_objectives.map((objective, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2
                          aria-hidden="true"
                          className="mt-1 h-4 w-4 shrink-0 text-[var(--accent-cyan)]"
                        />
                        <span>{objective}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ) : null}

            {/* Corpo editorial principal */}
            <Card className="p-5 sm:p-8">
              <SafeMarkdownRenderer markdown={content.body_markdown} />
            </Card>

            {/* Resumo dos principais conceitos */}
            {content.key_takeaways.length > 0 ? (
              <Card id="resumo-conceitos" className="scroll-mt-24">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    Resumo dos Principais Conceitos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {content.key_takeaways.map((point, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5"
                      >
                        {point}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ) : null}

            {/* Referências oficiais e materiais complementares vinculados da Biblioteca */}
            <Card id="referencias-biblioteca" className="scroll-mt-24">
              <CardHeader className="border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <CardTitle className="text-base">
                    Referências Oficiais e Materiais Complementares
                  </CardTitle>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Fontes técnicas verificadas vinculadas a este tópico na Biblioteca
                    da SOC Academy.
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
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                      Documentação Oficial e Referências Principais (
                      {primaryReferences.length})
                    </h3>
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
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Materiais Complementares e Frameworks (
                      {complementaryResources.length})
                    </h3>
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
                    Nenhum recurso da Biblioteca vinculado a este tópico até o momento.
                  </p>
                ) : null}
              </CardContent>
            </Card>

            {/* Bloco de conclusão do estudo teórico integrado ao motor da Fase 5 */}
            <Card
              id="conclusao-estudo"
              className="scroll-mt-24 border-[var(--border-strong)]"
            >
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    Registro de Conclusão do Estudo Teórico
                  </CardTitle>
                  <TopicStatusBadge status={status} />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Abrir ou ler esta página não marca o tópico como concluído
                  automaticamente. Registre explicitamente sua conclusão quando dominar
                  os conceitos acima.
                </p>
              </CardHeader>

              <CardContent className="space-y-4">
                {status === "locked" ? (
                  <Alert variant="warning" title="Tópico bloqueado por pré-requisitos">
                    Conclua {pendingPrerequisites.map((p) => p.code).join(", ")} no
                    Roadmap para habilitar o registro de progresso deste tópico.
                  </Alert>
                ) : (
                  <div className="space-y-3">
                    {(criteria.requireActivity || criteria.requireAssessment) && (
                      <Alert variant="info" title="Critérios adicionais configurados">
                        Este tópico também exige{" "}
                        {[
                          criteria.requireActivity && "atividade prática",
                          criteria.requireAssessment && "avaliação obrigatória",
                        ]
                          .filter(Boolean)
                          .join(" e ")}
                        . Concluir a teoria não marcará o tópico como totalmente
                        concluído até que todos os critérios sejam aprovados em{" "}
                        <Link
                          href="/avaliacoes"
                          className="font-medium text-[var(--accent-cyan)] underline-offset-2 hover:underline"
                        >
                          Avaliações
                        </Link>
                        .
                      </Alert>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5">
                      {topicVm.canStart ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={handleStartTopic}
                          disabled={isPending}
                        >
                          <Play aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>Marcar como em andamento</span>
                        </Button>
                      ) : null}

                      {!criteria.theoryCompleted ? (
                        <Button
                          variant="primary"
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
                  </div>
                )}

                {/* Navegação entre tópicos */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
                  {study.previousTopic ? (
                    <Link
                      href={`/estudos/${encodeURIComponent(study.previousTopic.slug)}`}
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
                      href="/roadmap"
                      className={buttonClasses({ variant: "ghost", size: "sm" })}
                    >
                      <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>Voltar ao Roadmap</span>
                    </Link>
                  )}

                  {study.nextTopic ? (
                    <Link
                      href={`/estudos/${encodeURIComponent(study.nextTopic.slug)}`}
                      className={buttonClasses({ variant: "secondary", size: "sm" })}
                    >
                      <span>
                        Próximo: {study.nextTopic.code} —{" "}
                        {study.nextTopic.title.slice(0, 34)}
                        {study.nextTopic.title.length > 34 ? "..." : ""}
                      </span>
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          </article>

          {/* Painel lateral direito de contexto (critérios, pré-requisitos, desbloqueios) */}
          <StudyContextSidebar
            study={study}
            isPending={isPending}
            onStart={handleStartTopic}
            onToggleTheory={handleToggleTheory}
          />
        </div>
      )}

      {/* Rodapé de conectividade do Roadmap para tópicos sem publicação */}
      {!editorMode &&
      !isPublished &&
      (prerequisites.length > 0 || dependents.length > 0) ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>
            Roadmap:{" "}
            <strong className="text-[var(--text-secondary)]">
              {study.roadmapTitle}
            </strong>
          </span>
          <Link
            href="/cursos"
            className="text-[var(--accent-cyan)] hover:text-[var(--accent-primary)]"
          >
            Ver índice completo de conteúdos →
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function StudyContextSidebar({
  study,
  isPending,
  onStart,
  onToggleTheory,
}: {
  study: TopicStudyViewModel;
  isPending: boolean;
  onStart: () => void;
  onToggleTheory: (completed: boolean) => void;
}) {
  const { topicVm } = study;
  const { criteria, prerequisites, dependents, status } = topicVm;

  return (
    <aside
      aria-label="Informações complementares do tópico"
      className="min-w-0 space-y-4 xl:sticky xl:top-20"
    >
      {/* Critérios de conclusão */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
            Critérios de Conclusão
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <ul className="space-y-2">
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
                <span>Estudo teórico</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {criteria.theoryCompleted ? "Concluído" : "Obrigatório"}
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
                <span>Atividade prática</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {criteria.activityCompleted
                  ? "Aprovada"
                  : criteria.requireActivity
                    ? "Obrigatória"
                    : "Opcional"}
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
                <span>Avaliação</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {criteria.assessmentPassed
                  ? "Aprovada"
                  : criteria.requireAssessment
                    ? "Obrigatória"
                    : "Opcional"}
              </span>
            </li>
          </ul>

          {status === "locked" ? (
            <p className="inline-flex items-center gap-1.5 text-[11px] text-[var(--status-warning)]">
              <Lock aria-hidden="true" className="h-3 w-3 shrink-0" />
              <span>Bloqueado por pré-requisitos</span>
            </p>
          ) : (
            <div className="flex flex-col gap-2 pt-1">
              {topicVm.canStart ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onStart}
                  disabled={isPending}
                  className="w-full"
                >
                  <Play aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Iniciar estudo</span>
                </Button>
              ) : null}
              <Button
                variant={criteria.theoryCompleted ? "outline" : "primary"}
                size="sm"
                onClick={() => onToggleTheory(!criteria.theoryCompleted)}
                disabled={isPending}
                className="w-full"
              >
                {criteria.theoryCompleted ? (
                  <>
                    <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Reabrir teoria</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Concluir teoria</span>
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pré-requisitos */}
      <Card>
        <CardHeader className="pb-2.5">
          <CardTitle className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
            Pré-requisitos ({prerequisites.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5 text-xs">
          {prerequisites.length === 0 ? (
            <p className="text-[var(--text-muted)]">
              Tópico de entrada — sem pré-requisitos.
            </p>
          ) : (
            prerequisites.map((prereq) => (
              <Link
                key={prereq.dependencyId}
                href={`/estudos/${encodeURIComponent(prereq.slug)}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-2 transition-colors hover:border-[var(--border-strong)]"
              >
                <span className="min-w-0 flex-1 truncate">
                  <span className="mr-1.5 font-mono text-[var(--accent-cyan)]">
                    {prereq.code}
                  </span>
                  <span className="text-[var(--text-primary)]">{prereq.title}</span>
                </span>
                <Badge variant={prereq.met ? "success" : "muted"}>
                  {prereq.met ? "OK" : "Pendente"}
                </Badge>
              </Link>
            ))
          )}
        </CardContent>
      </Card>

      {/* Desbloqueia */}
      <Card>
        <CardHeader className="pb-2.5">
          <CardTitle className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
            Desbloqueia ({dependents.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5 text-xs">
          {dependents.length === 0 ? (
            <p className="text-[var(--text-muted)]">
              Nenhum dependente direto cadastrado.
            </p>
          ) : (
            dependents.map((dep) => (
              <Link
                key={dep.id}
                href={`/estudos/${encodeURIComponent(dep.slug)}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-2 transition-colors hover:border-[var(--border-strong)]"
              >
                <span className="min-w-0 flex-1 truncate">
                  <span className="mr-1.5 font-mono text-[var(--accent-cyan)]">
                    {dep.code}
                  </span>
                  <span className="text-[var(--text-primary)]">{dep.title}</span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="h-3 w-3 shrink-0 text-[var(--text-muted)]"
                />
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </aside>
  );
}
