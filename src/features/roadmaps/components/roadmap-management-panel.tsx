"use client";

import { useState, useTransition } from "react";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  GitBranch,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField, Input } from "@/components/ui/input";
import {
  addTopicDependencyAction,
  archiveModuleAction,
  archiveTopicAction,
  createModuleAction,
  createTopicAction,
  removeTopicDependencyAction,
  reorderModuleAction,
  reorderTopicAction,
  restoreModuleAction,
  restoreTopicAction,
  updateModuleAction,
  updateRoadmapAction,
  updateTopicAction,
} from "@/features/roadmaps/actions";
import type {
  ModuleRecord,
  RoadmapViewModel,
  TopicDifficulty,
  TopicRecord,
} from "@/features/roadmaps/domain/types";
import { slugifyText } from "@/features/roadmaps/schemas";

interface RoadmapManagementPanelProps {
  viewModel: RoadmapViewModel;
  onMutated: () => void;
}

export function RoadmapManagementPanel({
  viewModel,
  onMutated,
}: RoadmapManagementPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);

  // Roadmap edit form
  const [roadmapTitle, setRoadmapTitle] = useState(viewModel.roadmap.title);
  const [roadmapDescription, setRoadmapDescription] = useState(
    viewModel.roadmap.description,
  );
  const [roadmapStatus, setRoadmapStatus] = useState<"active" | "planned">(
    viewModel.roadmap.status === "planned" ? "planned" : "active",
  );

  // Create module form
  const [modCode, setModCode] = useState("");
  const [modTitle, setModTitle] = useState("");
  const [modDescription, setModDescription] = useState("");
  const [modPracticalFocus, setModPracticalFocus] = useState("");

  // Edit module inline
  const [editingModule, setEditingModule] = useState<ModuleRecord | null>(null);

  // Create topic form
  const defaultModuleId = viewModel.modules[0]?.module.id ?? "";
  const [topicModuleId, setTopicModuleId] = useState(defaultModuleId);
  const [topicCode, setTopicCode] = useState("");
  const [topicTitle, setTopicTitle] = useState("");
  const [topicSlug, setTopicSlug] = useState("");
  const [topicObjective, setTopicObjective] = useState("");
  const [topicDescription, setTopicDescription] = useState("");
  const [topicDifficulty, setTopicDifficulty] = useState<TopicDifficulty>("beginner");
  const [topicMinutes, setTopicMinutes] = useState("90");
  const [requireTheory, setRequireTheory] = useState(true);
  const [requireActivity, setRequireActivity] = useState(false);
  const [requireAssessment, setRequireAssessment] = useState(false);

  // Edit topic inline
  const [editingTopic, setEditingTopic] = useState<TopicRecord | null>(null);

  // Dependency form
  const allActiveTopics = viewModel.modules.flatMap((m) => m.topics);
  const [depTopicId, setDepTopicId] = useState(allActiveTopics[1]?.topic.id ?? "");
  const [depPrereqId, setDepPrereqId] = useState(allActiveTopics[0]?.topic.id ?? "");

  const runAction = (action: () => Promise<{ ok: boolean; message: string }>) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await action();
      setFeedback({
        variant: result.ok ? "success" : "error",
        text: result.message,
      });
      if (result.ok) {
        onMutated();
      }
    });
  };

  return (
    <div className="space-y-6">
      <Alert variant="info" title="Área administrativa da estrutura curricular">
        Alterações nesta aba atualizam imediatamente as visualizações Guiada, Gráfica e
        o Dashboard. Nenhuma ação executa exclusão destrutiva: arquivamentos preservam
        integralmente o histórico de aprendizagem.
      </Alert>

      {feedback ? <Alert variant={feedback.variant}>{feedback.text}</Alert> : null}

      {/* 1. Editar Roadmap */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Dados do Roadmap</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              runAction(() =>
                updateRoadmapAction({
                  roadmapId: viewModel.roadmap.id,
                  title: roadmapTitle,
                  description: roadmapDescription,
                  status: roadmapStatus,
                }),
              );
            }}
          >
            <FormField id="rm-title" label="Título do roadmap">
              <Input
                id="rm-title"
                value={roadmapTitle}
                onChange={(e) => setRoadmapTitle(e.target.value)}
                required
                minLength={3}
                maxLength={160}
              />
            </FormField>

            <FormField id="rm-status" label="Estado do roadmap">
              <select
                id="rm-status"
                value={roadmapStatus}
                onChange={(e) =>
                  setRoadmapStatus(e.target.value as "active" | "planned")
                }
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="active">Ativo</option>
                <option value="planned">Planejado</option>
              </select>
            </FormField>

            <div className="md:col-span-2">
              <FormField id="rm-desc" label="Descrição">
                <textarea
                  id="rm-desc"
                  rows={2}
                  value={roadmapDescription}
                  onChange={(e) => setRoadmapDescription(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </FormField>
            </div>

            <div className="md:col-span-2">
              <Button type="submit" size="sm" disabled={isPending}>
                <Save aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Salvar metadados do roadmap</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 2. Dependências (DAG) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <GitBranch
              aria-hidden="true"
              className="h-4 w-4 text-[var(--accent-cyan)]"
            />
            <span>Dependências entre tópicos (DAG anti-ciclo)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              runAction(() =>
                addTopicDependencyAction({
                  roadmapId: viewModel.roadmap.id,
                  topicId: depTopicId,
                  prerequisiteTopicId: depPrereqId,
                }),
              );
            }}
          >
            <FormField id="dep-prereq" label="Pré-requisito obrigatório">
              <select
                id="dep-prereq"
                value={depPrereqId}
                onChange={(e) => setDepPrereqId(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                {allActiveTopics.map((t) => (
                  <option key={t.topic.id} value={t.topic.id}>
                    {t.topic.code} — {t.topic.title}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="dep-target" label="Tópico que depende dele">
              <select
                id="dep-target"
                value={depTopicId}
                onChange={(e) => setDepTopicId(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                {allActiveTopics.map((t) => (
                  <option key={t.topic.id} value={t.topic.id}>
                    {t.topic.code} — {t.topic.title}
                  </option>
                ))}
              </select>
            </FormField>

            <Button
              type="submit"
              size="sm"
              disabled={isPending || allActiveTopics.length < 2}
            >
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Vincular</span>
            </Button>
          </form>

          <div className="max-h-60 space-y-1.5 overflow-y-auto rounded-lg border border-[var(--border-subtle)] p-2.5">
            {viewModel.dependencies.length === 0 ? (
              <p className="py-2 text-center text-xs text-[var(--text-muted)]">
                Nenhuma dependência cadastrada neste roadmap.
              </p>
            ) : (
              viewModel.dependencies.map((edge) => {
                const prereq = viewModel.topicsById[edge.prerequisite_topic_id];
                const target = viewModel.topicsById[edge.topic_id];
                if (!prereq || !target) return null;

                return (
                  <div
                    key={edge.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs"
                  >
                    <span className="min-w-0 truncate text-[var(--text-secondary)]">
                      <span className="font-mono text-[var(--accent-cyan)]">
                        {prereq.topic.code}
                      </span>{" "}
                      →{" "}
                      <span className="font-mono text-[var(--text-primary)]">
                        {target.topic.code}
                      </span>{" "}
                      <span className="text-[var(--text-muted)]">
                        ({target.topic.title})
                      </span>
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isPending}
                      aria-label={`Remover dependência ${prereq.topic.code} para ${target.topic.code}`}
                      onClick={() =>
                        runAction(() =>
                          removeTopicDependencyAction({
                            roadmapId: viewModel.roadmap.id,
                            dependencyId: edge.id,
                          }),
                        )
                      }
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* 3. Módulos */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">
            Módulos ({viewModel.modules.length} ativos)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            className="grid gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 md:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                const res = await createModuleAction({
                  roadmapId: viewModel.roadmap.id,
                  code: modCode,
                  title: modTitle,
                  description: modDescription,
                  practicalFocus: modPracticalFocus,
                });
                if (res.ok) {
                  setModCode("");
                  setModTitle("");
                  setModDescription("");
                  setModPracticalFocus("");
                }
                return res;
              });
            }}
          >
            <FormField id="new-mod-code" label="Código (ex.: M10)">
              <Input
                id="new-mod-code"
                value={modCode}
                onChange={(e) => setModCode(e.target.value)}
                required
                placeholder="M10"
              />
            </FormField>
            <FormField id="new-mod-title" label="Título do novo módulo">
              <Input
                id="new-mod-title"
                value={modTitle}
                onChange={(e) => setModTitle(e.target.value)}
                required
                placeholder="Ex.: Detecção Avançada em Cloud"
              />
            </FormField>
            <FormField id="new-mod-desc" label="Descrição">
              <Input
                id="new-mod-desc"
                value={modDescription}
                onChange={(e) => setModDescription(e.target.value)}
                placeholder="Resumo do escopo do módulo"
              />
            </FormField>
            <FormField id="new-mod-focus" label="Foco prático">
              <Input
                id="new-mod-focus"
                value={modPracticalFocus}
                onChange={(e) => setModPracticalFocus(e.target.value)}
                placeholder="Laboratórios e entregáveis práticos"
              />
            </FormField>
            <div className="md:col-span-2">
              <Button type="submit" size="sm" disabled={isPending}>
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Criar módulo</span>
              </Button>
            </div>
          </form>

          <div className="space-y-2">
            {viewModel.modules.map((modVm, idx) => {
              const isEditing = editingModule?.id === modVm.module.id;
              return (
                <div
                  key={modVm.module.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
                >
                  {isEditing && editingModule ? (
                    <form
                      className="grid gap-2.5 md:grid-cols-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        runAction(async () => {
                          const res = await updateModuleAction({
                            roadmapId: viewModel.roadmap.id,
                            moduleId: editingModule.id,
                            code: editingModule.code,
                            title: editingModule.title,
                            description: editingModule.description,
                            practicalFocus: editingModule.practical_focus,
                          });
                          if (res.ok) setEditingModule(null);
                          return res;
                        });
                      }}
                    >
                      <Input
                        value={editingModule.code}
                        onChange={(e) =>
                          setEditingModule({ ...editingModule, code: e.target.value })
                        }
                        aria-label="Código do módulo"
                        required
                      />
                      <Input
                        value={editingModule.title}
                        onChange={(e) =>
                          setEditingModule({ ...editingModule, title: e.target.value })
                        }
                        aria-label="Título do módulo"
                        required
                      />
                      <Input
                        value={editingModule.description}
                        onChange={(e) =>
                          setEditingModule({
                            ...editingModule,
                            description: e.target.value,
                          })
                        }
                        aria-label="Descrição do módulo"
                      />
                      <Input
                        value={editingModule.practical_focus}
                        onChange={(e) =>
                          setEditingModule({
                            ...editingModule,
                            practical_focus: e.target.value,
                          })
                        }
                        aria-label="Foco prático do módulo"
                      />
                      <div className="flex gap-2 md:col-span-2">
                        <Button type="submit" size="sm" disabled={isPending}>
                          <Save aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>Salvar</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingModule(null)}
                        >
                          <X aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>Cancelar</span>
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="accent" className="font-mono">
                            {modVm.module.code}
                          </Badge>
                          <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                            {modVm.module.title}
                          </span>
                          <span className="text-xs text-[var(--text-muted)]">
                            ({modVm.totalActiveTopics} tópicos)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isPending || idx === 0}
                          aria-label={`Mover módulo ${modVm.module.code} para cima`}
                          onClick={() =>
                            runAction(() =>
                              reorderModuleAction({
                                roadmapId: viewModel.roadmap.id,
                                moduleId: modVm.module.id,
                                direction: "up",
                              }),
                            )
                          }
                        >
                          <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isPending || idx === viewModel.modules.length - 1}
                          aria-label={`Mover módulo ${modVm.module.code} para baixo`}
                          onClick={() =>
                            runAction(() =>
                              reorderModuleAction({
                                roadmapId: viewModel.roadmap.id,
                                moduleId: modVm.module.id,
                                direction: "down",
                              }),
                            )
                          }
                        >
                          <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isPending}
                          aria-label={`Editar módulo ${modVm.module.code}`}
                          onClick={() => setEditingModule(modVm.module)}
                        >
                          <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isPending}
                          aria-label={`Arquivar módulo ${modVm.module.code}`}
                          onClick={() =>
                            runAction(() =>
                              archiveModuleAction({
                                roadmapId: viewModel.roadmap.id,
                                moduleId: modVm.module.id,
                              }),
                            )
                          }
                        >
                          <Archive aria-hidden="true" className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {viewModel.archivedModules.length > 0 ? (
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Módulos arquivados ({viewModel.archivedModules.length})
              </p>
              {viewModel.archivedModules.map((mod) => (
                <div
                  key={mod.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-[var(--border-subtle)] px-3 py-2 text-xs"
                >
                  <span className="text-[var(--text-secondary)]">
                    <span className="mr-1.5 font-mono">{mod.code}</span>
                    {mod.title}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isPending}
                    onClick={() =>
                      runAction(() =>
                        restoreModuleAction({
                          roadmapId: viewModel.roadmap.id,
                          moduleId: mod.id,
                        }),
                      )
                    }
                  >
                    <RotateCcw aria-hidden="true" className="h-3 w-3" />
                    <span>Restaurar</span>
                  </Button>
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* 4. Tópicos */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">
            Tópicos ({viewModel.summary.totalTopics} ativos)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            className="grid gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 md:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                const res = await createTopicAction({
                  roadmapId: viewModel.roadmap.id,
                  moduleId: topicModuleId || defaultModuleId,
                  code: topicCode,
                  slug: topicSlug || slugifyText(`${topicCode}-${topicTitle}`),
                  title: topicTitle,
                  objective: topicObjective,
                  description: topicDescription,
                  difficulty: topicDifficulty,
                  estimatedMinutes: Number(topicMinutes) || 60,
                  requireTheory,
                  requireActivity,
                  requireAssessment,
                });
                if (res.ok) {
                  setTopicCode("");
                  setTopicTitle("");
                  setTopicSlug("");
                  setTopicObjective("");
                  setTopicDescription("");
                }
                return res;
              });
            }}
          >
            <FormField id="new-topic-module" label="Módulo">
              <select
                id="new-topic-module"
                value={topicModuleId || defaultModuleId}
                onChange={(e) => setTopicModuleId(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                {viewModel.modules.map((m) => (
                  <option key={m.module.id} value={m.module.id}>
                    {m.module.code} — {m.module.title}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="new-topic-code" label="Código (ex.: 1.5)">
              <Input
                id="new-topic-code"
                value={topicCode}
                onChange={(e) => setTopicCode(e.target.value)}
                required
                placeholder="1.5"
              />
            </FormField>

            <FormField id="new-topic-title" label="Título do tópico">
              <Input
                id="new-topic-title"
                value={topicTitle}
                onChange={(e) => {
                  const val = e.target.value;
                  setTopicTitle(val);
                  if (!topicSlug) {
                    setTopicSlug(slugifyText(`${topicCode}-${val}`));
                  }
                }}
                required
                placeholder="Título técnico do tópico"
              />
            </FormField>

            <FormField id="new-topic-slug" label="Slug">
              <Input
                id="new-topic-slug"
                value={topicSlug}
                onChange={(e) => setTopicSlug(e.target.value)}
                required
                placeholder="1-5-topico-exemplo"
              />
            </FormField>

            <FormField id="new-topic-diff" label="Dificuldade">
              <select
                id="new-topic-diff"
                value={topicDifficulty}
                onChange={(e) => setTopicDifficulty(e.target.value as TopicDifficulty)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="beginner">Fundamento</option>
                <option value="intermediate">Intermediário</option>
                <option value="advanced">Avançado</option>
              </select>
            </FormField>

            <FormField id="new-topic-min" label="Carga estimada (min)">
              <Input
                id="new-topic-min"
                type="number"
                min={15}
                max={2400}
                value={topicMinutes}
                onChange={(e) => setTopicMinutes(e.target.value)}
              />
            </FormField>

            <div className="md:col-span-2">
              <FormField id="new-topic-obj" label="Objetivo de aprendizagem">
                <Input
                  id="new-topic-obj"
                  value={topicObjective}
                  onChange={(e) => setTopicObjective(e.target.value)}
                  placeholder="O que o analista deve ser capaz de executar ao concluir"
                />
              </FormField>
            </div>

            <div className="md:col-span-2">
              <FormField id="new-topic-desc" label="Descrição técnica">
                <Input
                  id="new-topic-desc"
                  value={topicDescription}
                  onChange={(e) => setTopicDescription(e.target.value)}
                  placeholder="Conteúdos, protocolos, logs ou ferramentas abordadas"
                />
              </FormField>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)] md:col-span-2">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={requireTheory}
                  onChange={(e) => setRequireTheory(e.target.checked)}
                />
                <span>Exigir estudo teórico</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={requireActivity}
                  onChange={(e) => setRequireActivity(e.target.checked)}
                />
                <span>Exigir atividade prática</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={requireAssessment}
                  onChange={(e) => setRequireAssessment(e.target.checked)}
                />
                <span>Exigir avaliação obrigatória</span>
              </label>
            </div>

            <div className="md:col-span-2">
              <Button
                type="submit"
                size="sm"
                disabled={isPending || viewModel.modules.length === 0}
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Criar tópico</span>
              </Button>
            </div>
          </form>

          {/* Lista compacta de tópicos por módulo com edição, ordenação e arquivamento */}
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {viewModel.modules.map((modVm) =>
              modVm.topics.map((topicVm, idx) => {
                const isEditing = editingTopic?.id === topicVm.topic.id;

                return (
                  <div
                    key={topicVm.topic.id}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-2.5"
                  >
                    {isEditing && editingTopic ? (
                      <form
                        className="grid gap-2 md:grid-cols-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          runAction(async () => {
                            const res = await updateTopicAction({
                              roadmapId: viewModel.roadmap.id,
                              topicId: editingTopic.id,
                              moduleId: editingTopic.module_id,
                              code: editingTopic.code,
                              title: editingTopic.title,
                              description: editingTopic.description,
                              objective: editingTopic.objective,
                              difficulty: editingTopic.difficulty,
                              estimatedMinutes: editingTopic.estimated_minutes,
                              requireTheory: editingTopic.require_theory,
                              requireActivity: editingTopic.require_activity,
                              requireAssessment: editingTopic.require_assessment,
                            });
                            if (res.ok) setEditingTopic(null);
                            return res;
                          });
                        }}
                      >
                        <Input
                          value={editingTopic.code}
                          onChange={(e) =>
                            setEditingTopic({ ...editingTopic, code: e.target.value })
                          }
                          aria-label="Código do tópico"
                          required
                        />
                        <Input
                          value={editingTopic.title}
                          onChange={(e) =>
                            setEditingTopic({ ...editingTopic, title: e.target.value })
                          }
                          aria-label="Título do tópico"
                          required
                        />
                        <Input
                          value={editingTopic.objective}
                          onChange={(e) =>
                            setEditingTopic({
                              ...editingTopic,
                              objective: e.target.value,
                            })
                          }
                          aria-label="Objetivo do tópico"
                        />
                        <Input
                          type="number"
                          min={15}
                          max={2400}
                          value={editingTopic.estimated_minutes}
                          onChange={(e) =>
                            setEditingTopic({
                              ...editingTopic,
                              estimated_minutes: Number(e.target.value) || 60,
                            })
                          }
                          aria-label="Carga estimada em minutos"
                        />
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)] md:col-span-2">
                          <label className="inline-flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={editingTopic.require_theory}
                              onChange={(e) =>
                                setEditingTopic({
                                  ...editingTopic,
                                  require_theory: e.target.checked,
                                })
                              }
                            />
                            <span>Teoria</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={editingTopic.require_activity}
                              onChange={(e) =>
                                setEditingTopic({
                                  ...editingTopic,
                                  require_activity: e.target.checked,
                                })
                              }
                            />
                            <span>Atividade</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={editingTopic.require_assessment}
                              onChange={(e) =>
                                setEditingTopic({
                                  ...editingTopic,
                                  require_assessment: e.target.checked,
                                })
                              }
                            />
                            <span>Avaliação</span>
                          </label>
                        </div>
                        <div className="flex gap-2 md:col-span-2">
                          <Button type="submit" size="sm" disabled={isPending}>
                            <Save aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>Salvar</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingTopic(null)}
                          >
                            <X aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>Cancelar</span>
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1 truncate">
                          <span className="mr-1.5 font-mono text-[var(--text-muted)]">
                            {modVm.module.code}
                          </span>
                          <span className="mr-1.5 font-mono font-semibold text-[var(--accent-cyan)]">
                            {topicVm.topic.code}
                          </span>
                          <span className="text-[var(--text-primary)]">
                            {topicVm.topic.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isPending || idx === 0}
                            aria-label={`Mover tópico ${topicVm.topic.code} para cima`}
                            onClick={() =>
                              runAction(() =>
                                reorderTopicAction({
                                  roadmapId: viewModel.roadmap.id,
                                  topicId: topicVm.topic.id,
                                  direction: "up",
                                }),
                              )
                            }
                          >
                            <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isPending || idx === modVm.topics.length - 1}
                            aria-label={`Mover tópico ${topicVm.topic.code} para baixo`}
                            onClick={() =>
                              runAction(() =>
                                reorderTopicAction({
                                  roadmapId: viewModel.roadmap.id,
                                  topicId: topicVm.topic.id,
                                  direction: "down",
                                }),
                              )
                            }
                          >
                            <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isPending}
                            aria-label={`Editar tópico ${topicVm.topic.code}`}
                            onClick={() => setEditingTopic(topicVm.topic)}
                          >
                            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isPending}
                            aria-label={`Arquivar tópico ${topicVm.topic.code}`}
                            onClick={() =>
                              runAction(() =>
                                archiveTopicAction({
                                  roadmapId: viewModel.roadmap.id,
                                  topicId: topicVm.topic.id,
                                }),
                              )
                            }
                          >
                            <Archive aria-hidden="true" className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }),
            )}
          </div>

          {viewModel.archivedTopics.length > 0 ? (
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Tópicos arquivados ({viewModel.archivedTopics.length})
              </p>
              {viewModel.archivedTopics.map((topic) => (
                <div
                  key={topic.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-[var(--border-subtle)] px-3 py-2 text-xs"
                >
                  <span className="text-[var(--text-secondary)]">
                    <span className="mr-1.5 font-mono">{topic.code}</span>
                    {topic.title}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isPending}
                    onClick={() =>
                      runAction(() =>
                        restoreTopicAction({
                          roadmapId: viewModel.roadmap.id,
                          topicId: topic.id,
                        }),
                      )
                    }
                  >
                    <RotateCcw aria-hidden="true" className="h-3 w-3" />
                    <span>Restaurar</span>
                  </Button>
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
