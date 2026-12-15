"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, ArrowRight, GitFork, Plus, RotateCcw, Star } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormField, Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress-bar";
import {
  archiveRoadmapAction,
  createRoadmapAction,
  restoreRoadmapAction,
  setPrimaryRoadmapAction,
} from "@/features/roadmaps/actions";
import type { RoadmapListItem } from "@/features/roadmaps/domain/types";
import { slugifyText } from "@/features/roadmaps/schemas";
import { ROADMAP_STATUS_META } from "./status-badge";

interface TracksWorkspaceProps {
  roadmaps: readonly RoadmapListItem[];
}

export function TracksWorkspace({ roadmaps }: TracksWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"active" | "planned">("planned");

  const activeAndPlanned = roadmaps.filter((item) => item.roadmap.archived_at === null);
  const archived = roadmaps.filter((item) => item.roadmap.archived_at !== null);

  const runAction = (action: () => Promise<{ ok: boolean; message: string }>) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await action();
      setFeedback({ variant: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Trilhas de Formação
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Gerencie sua trilha principal ativa de SOC N1 e acompanhe as trilhas
            planejadas de evolução profissional.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setShowCreateForm((prev) => !prev)}
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          <span>{showCreateForm ? "Fechar formulário" : "Novo roadmap"}</span>
        </Button>
      </div>

      {feedback ? <Alert variant={feedback.variant}>{feedback.text}</Alert> : null}

      {showCreateForm ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Criar nova trilha / roadmap</CardTitle>
            <CardDescription>
              Novos roadmaps podem ser criados como planejados ou ativos e organizados
              em módulos e tópicos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-4 md:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
                  const res = await createRoadmapAction({
                    title,
                    slug: slug || slugifyText(title),
                    description,
                    status,
                  });
                  if (res.ok) {
                    setTitle("");
                    setSlug("");
                    setDescription("");
                    setShowCreateForm(false);
                  }
                  return res;
                });
              }}
            >
              <FormField id="track-title" label="Título da trilha">
                <Input
                  id="track-title"
                  value={title}
                  onChange={(e) => {
                    const next = e.target.value;
                    setTitle(next);
                    if (!slug) setSlug(slugifyText(next));
                  }}
                  required
                  minLength={3}
                  placeholder="Ex.: Especialização em Detection Engineering"
                />
              </FormField>

              <FormField id="track-slug" label="Slug">
                <Input
                  id="track-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  required
                  placeholder="especializacao-detection-engineering"
                />
              </FormField>

              <FormField id="track-status" label="Estado inicial">
                <select
                  id="track-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "active" | "planned")}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="planned">Planejado</option>
                  <option value="active">Ativo</option>
                </select>
              </FormField>

              <FormField id="track-desc" label="Descrição">
                <Input
                  id="track-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Objetivo e público-alvo desta trilha"
                />
              </FormField>

              <div className="md:col-span-2">
                <Button type="submit" size="sm" disabled={isPending}>
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Criar roadmap</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Trilhas ativas e planejadas */}
      <div className="grid gap-4 lg:grid-cols-2">
        {activeAndPlanned.map((item) => {
          const { roadmap } = item;
          const statusMeta = ROADMAP_STATUS_META[roadmap.status];

          return (
            <Card
              key={roadmap.id}
              className={
                roadmap.is_primary
                  ? "border-[var(--border-accent)] lg:col-span-2"
                  : undefined
              }
            >
              <CardHeader className="items-start">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]">
                      <GitFork aria-hidden="true" className="h-4 w-4" />
                    </span>
                    {roadmap.is_primary ? (
                      <Badge variant="accent">Principal</Badge>
                    ) : null}
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </div>
                  <CardTitle className="text-base">{roadmap.title}</CardTitle>
                  <CardDescription className="leading-relaxed">
                    {roadmap.description || "Sem descrição registrada."}
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 text-xs">
                  <div>
                    <p className="text-[var(--text-muted)]">Módulos</p>
                    <p className="mt-0.5 text-base font-semibold text-[var(--text-primary)]">
                      {item.activeModulesCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Tópicos ativos</p>
                    <p className="mt-0.5 text-base font-semibold text-[var(--text-primary)]">
                      {item.activeTopicsCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Progresso</p>
                    <p className="mt-0.5 text-base font-semibold text-[var(--accent-cyan)]">
                      {item.progressPercent}%
                    </p>
                  </div>
                </div>

                {item.activeTopicsCount > 0 ? (
                  <ProgressBar
                    value={item.progressPercent}
                    label={`Progresso de ${roadmap.title}`}
                  />
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    Trilha reservada conforme planejamento curricular. Ainda sem módulos
                    ou tópicos cadastrados.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href={`/roadmap?slug=${encodeURIComponent(roadmap.slug)}`}
                    className={buttonClasses({
                      variant: roadmap.is_primary ? "primary" : "secondary",
                      size: "sm",
                    })}
                  >
                    <span>
                      {item.activeTopicsCount > 0
                        ? "Abrir Roadmap"
                        : "Gerenciar trilha"}
                    </span>
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>

                  {!roadmap.is_primary ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          runAction(() =>
                            setPrimaryRoadmapAction({ roadmapId: roadmap.id }),
                          )
                        }
                      >
                        <Star aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Definir como principal</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          runAction(() =>
                            archiveRoadmapAction({ roadmapId: roadmap.id }),
                          )
                        }
                      >
                        <Archive aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Arquivar</span>
                      </Button>
                    </>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Trilhas arquivadas */}
      {archived.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              Trilhas arquivadas ({archived.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {archived.map(({ roadmap }) => (
              <div
                key={roadmap.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-[var(--border-subtle)] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-medium text-[var(--text-primary)]">
                    {roadmap.title}
                  </p>
                  <p className="text-[var(--text-muted)]">
                    Histórico preservado · Slug: {roadmap.slug}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isPending}
                  onClick={() =>
                    runAction(() => restoreRoadmapAction({ roadmapId: roadmap.id }))
                  }
                >
                  <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Restaurar</span>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
