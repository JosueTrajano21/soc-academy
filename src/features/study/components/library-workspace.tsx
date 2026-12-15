"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  Archive,
  BookOpen,
  ExternalLink,
  Filter,
  Link2,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  X,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Input } from "@/components/ui/input";
import { DIFFICULTY_META } from "@/features/roadmaps/components/status-badge";
import type { TopicDifficulty } from "@/features/roadmaps/domain/types";
import {
  archiveResourceAction,
  createResourceAction,
  linkTopicResourceAction,
  restoreResourceAction,
  unlinkTopicResourceAction,
} from "@/features/study/actions";
import {
  MATERIAL_TYPE_LABELS,
  RELATION_ROLE_LABELS,
  RESOURCE_CATEGORY_META,
  type LibraryCatalogViewModel,
  type ResourceCategory,
  type ResourceLanguage,
  type ResourceMaterialType,
  type TopicResourceRole,
} from "@/features/study/domain/types";

interface LibraryWorkspaceProps {
  catalog: LibraryCatalogViewModel;
}

const ALL_CATEGORIES = Object.keys(RESOURCE_CATEGORY_META) as ResourceCategory[];
const ALL_MATERIAL_TYPES = Object.keys(MATERIAL_TYPE_LABELS) as ResourceMaterialType[];

export function LibraryWorkspace({ catalog }: LibraryWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Filter states
  const [selectedCategory, setSelectedCategory] = useState<"all" | ResourceCategory>(
    "all",
  );
  const [selectedType, setSelectedType] = useState<"all" | ResourceMaterialType>("all");
  const [selectedLevel, setSelectedLevel] = useState<"all" | TopicDifficulty>("all");
  const [selectedTopicId, setSelectedTopicId] = useState<string>("all");
  const [officialOnly, setOfficialOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Management mode
  const [manageMode, setManageMode] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);

  // Create resource form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [institution, setInstitution] = useState("");
  const [sourceLabel, setSourceLabel] = useState("Documentação Oficial");
  const [category, setCategory] = useState<ResourceCategory>("official_docs");
  const [materialType, setMaterialType] =
    useState<ResourceMaterialType>("documentation");
  const [level, setLevel] = useState<TopicDifficulty>("beginner");
  const [language, setLanguage] = useState<ResourceLanguage>("en");
  const [isOfficial, setIsOfficial] = useState(true);
  const [initialTopicId, setInitialTopicId] = useState("");
  const [initialRole, setInitialRole] = useState<TopicResourceRole>("complementary");

  // Quick topic link form
  const [linkResourceId, setLinkResourceId] = useState(
    catalog.activeResources[0]?.resource.id ?? "",
  );
  const [linkTopicId, setLinkTopicId] = useState(catalog.topics[0]?.id ?? "");
  const [linkRole, setLinkRole] = useState<TopicResourceRole>("complementary");

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredResources = useMemo(() => {
    return catalog.activeResources.filter((entry) => {
      const { resource, linkedTopics } = entry;
      if (selectedCategory !== "all" && resource.category !== selectedCategory) {
        return false;
      }
      if (selectedType !== "all" && resource.material_type !== selectedType) {
        return false;
      }
      if (selectedLevel !== "all" && resource.level !== selectedLevel) {
        return false;
      }
      if (officialOnly && !resource.is_official) {
        return false;
      }
      if (
        selectedTopicId !== "all" &&
        !linkedTopics.some((t) => t.topicId === selectedTopicId)
      ) {
        return false;
      }
      if (!normalizedQuery) return true;

      return (
        resource.title.toLowerCase().includes(normalizedQuery) ||
        resource.description.toLowerCase().includes(normalizedQuery) ||
        resource.institution.toLowerCase().includes(normalizedQuery) ||
        resource.source_label.toLowerCase().includes(normalizedQuery) ||
        linkedTopics.some(
          (t) =>
            t.code.toLowerCase().includes(normalizedQuery) ||
            t.title.toLowerCase().includes(normalizedQuery),
        )
      );
    });
  }, [
    catalog.activeResources,
    selectedCategory,
    selectedType,
    selectedLevel,
    selectedTopicId,
    officialOnly,
    normalizedQuery,
  ]);

  const officialCount = catalog.activeResources.filter(
    (item) => item.resource.is_official,
  ).length;

  const hasActiveFilters =
    selectedCategory !== "all" ||
    selectedType !== "all" ||
    selectedLevel !== "all" ||
    selectedTopicId !== "all" ||
    officialOnly ||
    normalizedQuery.length > 0;

  const clearFilters = () => {
    setSelectedCategory("all");
    setSelectedType("all");
    setSelectedLevel("all");
    setSelectedTopicId("all");
    setOfficialOnly(false);
    setSearchQuery("");
  };

  const runAction = (action: () => Promise<{ ok: boolean; message: string }>) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await action();
      setFeedback({ variant: res.ok ? "success" : "error", text: res.message });
      if (res.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Biblioteca de Recursos
            </h1>
            <Badge variant="accent">
              {catalog.activeResources.length} materiais curados
            </Badge>
            <Badge variant="success">{officialCount} fontes oficiais</Badge>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
            Acervo técnico persistido e vinculado aos tópicos do currículo SOC N1:
            documentações oficiais, ferramentas defensivas, guias, frameworks, cursos e
            laboratórios externos verificados.
          </p>
        </div>

        <Button
          variant={manageMode ? "primary" : "secondary"}
          size="sm"
          onClick={() => setManageMode((prev) => !prev)}
        >
          <Settings2 aria-hidden="true" className="h-3.5 w-3.5" />
          <span>{manageMode ? "Voltar à Biblioteca" : "Gerenciar Biblioteca"}</span>
        </Button>
      </div>

      {feedback ? <Alert variant={feedback.variant}>{feedback.text}</Alert> : null}

      {/* Painel administrativo separado para cadastro, vínculo N:N e arquivamento */}
      {manageMode ? (
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                Cadastrar novo recurso verificado
              </CardTitle>
              <CardDescription>
                Apenas URLs HTTP/HTTPS válidas são aceitas. Nenhum dado é excluído
                permanentemente; arquivamentos preservam o histórico.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="grid gap-4 md:grid-cols-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    const res = await createResourceAction({
                      title,
                      description,
                      url,
                      institution,
                      sourceLabel,
                      category,
                      materialType,
                      level,
                      language,
                      isOfficial,
                      topicIds: initialTopicId ? [initialTopicId] : [],
                      relationRole: initialRole,
                    });
                    if (res.ok) {
                      setTitle("");
                      setDescription("");
                      setUrl("");
                      setInstitution("");
                      setInitialTopicId("");
                    }
                    return res;
                  });
                }}
              >
                <FormField id="res-title" label="Título do recurso">
                  <Input
                    id="res-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    placeholder="Ex.: Microsoft Learn — Event ID 4688"
                  />
                </FormField>

                <FormField id="res-url" label="URL externa (HTTPS)">
                  <Input
                    id="res-url"
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    required
                    placeholder="https://..."
                  />
                </FormField>

                <FormField id="res-inst" label="Instituição / Autoria">
                  <Input
                    id="res-inst"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    required
                    placeholder="Ex.: Microsoft Learn, MITRE, NIST"
                  />
                </FormField>

                <FormField id="res-source" label="Identificação da fonte">
                  <Input
                    id="res-source"
                    value={sourceLabel}
                    onChange={(e) => setSourceLabel(e.target.value)}
                    required
                    placeholder="Ex.: Documentação Oficial"
                  />
                </FormField>

                <FormField id="res-cat" label="Categoria">
                  <select
                    id="res-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    {ALL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {RESOURCE_CATEGORY_META[cat].label}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="res-type" label="Tipo de material">
                  <select
                    id="res-type"
                    value={materialType}
                    onChange={(e) =>
                      setMaterialType(e.target.value as ResourceMaterialType)
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    {ALL_MATERIAL_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {MATERIAL_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="res-level" label="Nível de conhecimento">
                  <select
                    id="res-level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value as TopicDifficulty)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    <option value="beginner">Fundamento</option>
                    <option value="intermediate">Intermediário</option>
                    <option value="advanced">Avançado</option>
                  </select>
                </FormField>

                <FormField id="res-lang" label="Idioma">
                  <select
                    id="res-lang"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as ResourceLanguage)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    <option value="pt-BR">Português (PT-BR)</option>
                    <option value="en">Inglês (EN)</option>
                    <option value="es">Espanhol (ES)</option>
                  </select>
                </FormField>

                <div className="md:col-span-2">
                  <FormField id="res-desc" label="Descrição objetiva">
                    <textarea
                      id="res-desc"
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      required
                      minLength={10}
                      placeholder="Explique objetivamente por que este recurso ajuda um Analista SOC N1."
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                  </FormField>
                </div>

                <FormField id="res-topic" label="Vincular a um tópico (opcional)">
                  <select
                    id="res-topic"
                    value={initialTopicId}
                    onChange={(e) => setInitialTopicId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    <option value="">Sem vínculo inicial</option>
                    {catalog.topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.moduleCode} · {t.code} — {t.title}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="res-role" label="Papel do vínculo">
                  <select
                    id="res-role"
                    value={initialRole}
                    onChange={(e) =>
                      setInitialRole(e.target.value as TopicResourceRole)
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    {(Object.keys(RELATION_ROLE_LABELS) as TopicResourceRole[]).map(
                      (r) => (
                        <option key={r} value={r}>
                          {RELATION_ROLE_LABELS[r]}
                        </option>
                      ),
                    )}
                  </select>
                </FormField>

                <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={isOfficial}
                      onChange={(e) => setIsOfficial(e.target.checked)}
                    />
                    <span>Fonte oficial / fabricante / instituição normativa</span>
                  </label>

                  <Button type="submit" size="sm" disabled={isPending}>
                    <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Adicionar à Biblioteca</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Vincular recurso existente a tópico */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Link2
                  aria-hidden="true"
                  className="h-4 w-4 text-[var(--accent-cyan)]"
                />
                <span>Associar recurso existente a tópico do Roadmap</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                className="grid gap-3 md:grid-cols-[1fr_1fr_180px_auto] md:items-end"
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(() =>
                    linkTopicResourceAction({
                      resourceId: linkResourceId,
                      topicId: linkTopicId,
                      relationRole: linkRole,
                    }),
                  );
                }}
              >
                <FormField id="link-res" label="Recurso">
                  <select
                    id="link-res"
                    value={linkResourceId}
                    onChange={(e) => setLinkResourceId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
                  >
                    {catalog.activeResources.map((item) => (
                      <option key={item.resource.id} value={item.resource.id}>
                        {item.resource.title}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="link-topic" label="Tópico">
                  <select
                    id="link-topic"
                    value={linkTopicId}
                    onChange={(e) => setLinkTopicId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
                  >
                    {catalog.topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code} — {t.title}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="link-role" label="Tipo de vínculo">
                  <select
                    id="link-role"
                    value={linkRole}
                    onChange={(e) => setLinkRole(e.target.value as TopicResourceRole)}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
                  >
                    {(Object.keys(RELATION_ROLE_LABELS) as TopicResourceRole[]).map(
                      (r) => (
                        <option key={r} value={r}>
                          {RELATION_ROLE_LABELS[r]}
                        </option>
                      ),
                    )}
                  </select>
                </FormField>

                <Button
                  type="submit"
                  size="sm"
                  disabled={
                    isPending ||
                    catalog.activeResources.length === 0 ||
                    catalog.topics.length === 0
                  }
                >
                  <span>Vincular</span>
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Recursos arquivados */}
          {catalog.archivedResources.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  Recursos arquivados ({catalog.archivedResources.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {catalog.archivedResources.map((res) => (
                  <div
                    key={res.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-[var(--border-subtle)] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">
                        {res.title}
                      </p>
                      <p className="text-[var(--text-muted)]">{res.institution}</p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() => restoreResourceAction({ resourceId: res.id }))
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
      ) : null}

      {/* Categorias da Biblioteca */}
      <div
        role="group"
        aria-label="Filtrar recursos por categoria"
        className="flex flex-wrap gap-1.5"
      >
        <button
          type="button"
          aria-pressed={selectedCategory === "all"}
          onClick={() => setSelectedCategory("all")}
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            selectedCategory === "all"
              ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          }`}
        >
          Todas ({catalog.activeResources.length})
        </button>

        {ALL_CATEGORIES.map((cat) => {
          const count = catalog.countsByCategory[cat];
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              {RESOURCE_CATEGORY_META[cat].shortLabel} ({count})
            </button>
          );
        })}
      </div>

      {/* Barra de pesquisa e filtros combinados */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_180px_160px_minmax(0,1fr)_auto]">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, fonte, instituição ou tópico..."
              aria-label="Buscar na Biblioteca de Recursos"
              className="py-1.5 pl-9 text-xs"
            />
          </div>

          <select
            aria-label="Filtrar por tipo de material"
            value={selectedType}
            onChange={(e) =>
              setSelectedType(e.target.value as "all" | ResourceMaterialType)
            }
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          >
            <option value="all">Todos os tipos</option>
            {ALL_MATERIAL_TYPES.map((t) => (
              <option key={t} value={t}>
                {MATERIAL_TYPE_LABELS[t]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por nível"
            value={selectedLevel}
            onChange={(e) =>
              setSelectedLevel(e.target.value as "all" | TopicDifficulty)
            }
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          >
            <option value="all">Todos os níveis</option>
            <option value="beginner">Fundamento</option>
            <option value="intermediate">Intermediário</option>
            <option value="advanced">Avançado</option>
          </select>

          <select
            aria-label="Filtrar por tópico do Roadmap"
            value={selectedTopicId}
            onChange={(e) => setSelectedTopicId(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          >
            <option value="all">Todos os tópicos</option>
            {catalog.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} — {t.title}
              </option>
            ))}
          </select>

          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={officialOnly}
                onChange={(e) => setOfficialOnly(e.target.checked)}
              />
              <span>Oficiais</span>
            </label>

            {hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Limpar</span>
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Resultados */}
      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <Filter aria-hidden="true" className="h-3.5 w-3.5" />
          <span>
            Exibindo{" "}
            <strong className="text-[var(--text-primary)]">
              {filteredResources.length}
            </strong>{" "}
            de {catalog.activeResources.length} recurso(s)
          </span>
        </span>
        <Link
          href="/recursos"
          className="text-[var(--accent-cyan)] hover:text-[var(--accent-primary)]"
        >
          Ver diretório rápido (/recursos) →
        </Link>
      </div>

      {filteredResources.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={<BookOpen aria-hidden="true" className="h-5 w-5" />}
              title="Nenhum recurso encontrado com os filtros atuais"
              description="Ajuste a categoria, o tópico ou o termo de busca para explorar os materiais da Biblioteca."
              action={
                hasActiveFilters ? (
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    Limpar filtros
                  </Button>
                ) : undefined
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredResources.map(({ resource, linkedTopics }) => {
            const catMeta = RESOURCE_CATEGORY_META[resource.category];
            const diffMeta = DIFFICULTY_META[resource.level];

            return (
              <Card
                key={resource.id}
                className="flex flex-col justify-between p-4 sm:p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="accent">{catMeta.shortLabel}</Badge>
                        <Badge variant="default">
                          {MATERIAL_TYPE_LABELS[resource.material_type]}
                        </Badge>
                        <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
                        {resource.is_official ? (
                          <Badge variant="success">
                            <ShieldCheck aria-hidden="true" className="h-3 w-3" />
                            <span>Oficial</span>
                          </Badge>
                        ) : null}
                      </div>

                      <h2 className="text-sm font-semibold leading-snug text-[var(--text-primary)] sm:text-base">
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--accent-cyan)]"
                        >
                          <span>{resource.title}</span>
                          <ExternalLink
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                          />
                        </a>
                      </h2>
                    </div>

                    {manageMode ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isPending}
                        aria-label={`Arquivar recurso ${resource.title}`}
                        onClick={() =>
                          runAction(() =>
                            archiveResourceAction({ resourceId: resource.id }),
                          )
                        }
                      >
                        <Archive aria-hidden="true" className="h-3.5 w-3.5" />
                      </Button>
                    ) : null}
                  </div>

                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {resource.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
                    <span>
                      <strong className="text-[var(--text-secondary)]">Fonte:</strong>{" "}
                      {resource.institution}
                    </span>
                    <span>·</span>
                    <span>{resource.source_label}</span>
                    <span>·</span>
                    <span className="uppercase">{resource.language}</span>
                  </div>
                </div>

                {/* Tópicos relacionados do Roadmap */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {linkedTopics.length === 0 ? (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Sem tópico vinculado
                      </span>
                    ) : (
                      linkedTopics.map((topicLink) => (
                        <span
                          key={topicLink.linkId}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 text-[11px]"
                        >
                          <Link
                            href={`/estudos/${encodeURIComponent(topicLink.slug)}`}
                            className="font-mono text-[var(--accent-cyan)] hover:underline"
                            title={`${topicLink.moduleCode} · ${topicLink.code} — ${topicLink.title}`}
                          >
                            {topicLink.code}
                          </Link>
                          {manageMode ? (
                            <button
                              type="button"
                              disabled={isPending}
                              aria-label={`Desvincular tópico ${topicLink.code}`}
                              onClick={() =>
                                runAction(() =>
                                  unlinkTopicResourceAction({
                                    linkId: topicLink.linkId,
                                  }),
                                )
                              }
                              className="text-[var(--text-muted)] hover:text-[var(--status-danger)]"
                            >
                              <X aria-hidden="true" className="h-3 w-3" />
                            </button>
                          ) : null}
                        </span>
                      ))
                    )}
                  </div>

                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-cyan)] hover:text-[var(--accent-primary)]"
                  >
                    <span>Acessar fonte</span>
                    <ExternalLink aria-hidden="true" className="h-3 w-3" />
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
