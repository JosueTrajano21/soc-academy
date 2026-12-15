"use client";

import { useState, useTransition } from "react";
import { Archive, Eye, FileEdit, Save } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField, Input } from "@/components/ui/input";
import {
  archiveTopicContentAction,
  saveTopicContentAction,
} from "@/features/study/actions";
import type { TopicContentRecord } from "@/features/study/domain/types";
import { SafeMarkdownRenderer } from "./safe-markdown-renderer";

interface TopicContentEditorProps {
  topicId: string;
  topicCode: string;
  topicTitle: string;
  content: TopicContentRecord | null;
  onSaved: () => void;
}

export function TopicContentEditor({
  topicId,
  topicCode,
  topicTitle,
  content,
  onSaved,
}: TopicContentEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);

  const [status, setStatus] = useState<"draft" | "published">(
    content?.status === "published" ? "published" : "draft",
  );
  const [summary, setSummary] = useState(content?.summary ?? "");
  const [bodyMarkdown, setBodyMarkdown] = useState(content?.body_markdown ?? "");
  const [objectivesText, setObjectivesText] = useState(
    (content?.learning_objectives ?? []).join("\n"),
  );
  const [takeawaysText, setTakeawaysText] = useState(
    (content?.key_takeaways ?? []).join("\n"),
  );
  const [readMinutes, setReadMinutes] = useState(
    content?.estimated_read_minutes ? String(content.estimated_read_minutes) : "",
  );
  const [editorialNotes, setEditorialNotes] = useState(content?.editorial_notes ?? "");

  const parseLines = (raw: string): string[] =>
    raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 5);

  const handleSave = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await saveTopicContentAction({
        topicId,
        status,
        summary,
        bodyMarkdown,
        learningObjectives: parseLines(objectivesText),
        keyTakeaways: parseLines(takeawaysText),
        estimatedReadMinutes: readMinutes.trim() ? Number(readMinutes) : null,
        editorialNotes,
      });

      setFeedback({ variant: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        onSaved();
      }
    });
  };

  const handleArchive = () => {
    if (!content) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await archiveTopicContentAction({
        contentId: content.id,
        topicId,
      });
      setFeedback({ variant: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        onSaved();
      }
    });
  };

  return (
    <Card className="border-[var(--border-strong)]">
      <CardHeader className="border-b border-[var(--border-subtle)] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base">
              Editor Editorial — {topicCode} {topicTitle}
            </CardTitle>
            <Badge variant={content?.status === "published" ? "success" : "warning"}>
              {content
                ? `${content.status === "published" ? "Publicado" : "Rascunho"} · v${content.version}`
                : "Novo conteúdo"}
            </Badge>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Markdown estruturado seguro contra XSS. Editar ou publicar novas versões
            preserva integralmente o histórico de progresso do tópico.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant={activeTab === "edit" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setActiveTab("edit")}
          >
            <FileEdit aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Editar</span>
          </Button>
          <Button
            variant={activeTab === "preview" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setActiveTab("preview")}
          >
            <Eye aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Pré-visualizar</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {feedback ? (
          <Alert variant={feedback.variant} className="mb-4">
            {feedback.text}
          </Alert>
        ) : null}

        {activeTab === "preview" ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6">
            {bodyMarkdown.trim() ? (
              <SafeMarkdownRenderer markdown={bodyMarkdown} />
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                Nenhum texto em Markdown inserido ainda para pré-visualização.
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                id="content-status"
                label="Estado editorial"
                description="Somente conteúdos marcados como Publicado aparecem prontos para estudo."
              >
                <select
                  id="content-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "draft" | "published")}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="draft">Rascunho (Em preparação)</option>
                  <option value="published">Publicado (Disponível para estudo)</option>
                </select>
              </FormField>

              <FormField
                id="content-read-minutes"
                label="Tempo estimado de leitura (min)"
                description="Deixe em branco para cálculo automático com base na densidade do texto."
              >
                <Input
                  id="content-read-minutes"
                  type="number"
                  min={5}
                  max={600}
                  value={readMinutes}
                  onChange={(e) => setReadMinutes(e.target.value)}
                  placeholder="Ex.: 35"
                />
              </FormField>
            </div>

            <FormField id="content-summary" label="Resumo introdutório">
              <textarea
                id="content-summary"
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                maxLength={600}
                placeholder="Síntese técnica do que o estudante vai dominar neste tópico..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </FormField>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                id="content-objectives"
                label="Objetivos de aprendizagem (um por linha)"
              >
                <textarea
                  id="content-objectives"
                  rows={4}
                  value={objectivesText}
                  onChange={(e) => setObjectivesText(e.target.value)}
                  placeholder="Um objetivo verificável por linha..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </FormField>

              <FormField
                id="content-takeaways"
                label="Resumo dos principais conceitos (um por linha)"
              >
                <textarea
                  id="content-takeaways"
                  rows={4}
                  value={takeawaysText}
                  onChange={(e) => setTakeawaysText(e.target.value)}
                  placeholder="Pontos-chave para revisão rápida..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </FormField>
            </div>

            <FormField
              id="content-markdown"
              label="Corpo técnico em Markdown (GFM)"
              description="Suporta títulos ##/### (geram índice automático), tabelas, blocos de código e callouts > [!IMPORTANT], > [!TIP], > [!WARNING]."
            >
              <textarea
                id="content-markdown"
                rows={16}
                value={bodyMarkdown}
                onChange={(e) => setBodyMarkdown(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-3 font-mono text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </FormField>

            <FormField
              id="content-notes"
              label="Notas editoriais / registro de revisão"
            >
              <Input
                id="content-notes"
                value={editorialNotes}
                onChange={(e) => setEditorialNotes(e.target.value)}
                placeholder="Ex.: Revisado com documentação Microsoft Learn e MITRE ATT&CK."
              />
            </FormField>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button type="submit" variant="primary" size="sm" disabled={isPending}>
                <Save aria-hidden="true" className="h-3.5 w-3.5" />
                <span>
                  {status === "published" ? "Salvar e publicar" : "Salvar rascunho"}
                </span>
              </Button>

              {content ? (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={isPending}
                  onClick={handleArchive}
                >
                  <Archive aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Arquivar versão atual</span>
                </Button>
              ) : null}
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
