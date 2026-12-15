"use client";

import { useMemo, useState } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { BookOpen, Focus, GitBranch, Layers, Maximize2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  deriveStageDependencyGraph,
  getDownstreamDescendants,
  getUpstreamAncestors,
} from "@/features/roadmaps/domain/dag";
import type {
  ModuleComputedStatus,
  ModuleViewModel,
  RoadmapViewModel,
  TopicStatus,
} from "@/features/roadmaps/domain/types";
import { MODULE_STATUS_META, TOPIC_STATUS_META } from "./status-badge";

interface ModuleHeaderNodeData extends Record<string, unknown> {
  code: string;
  title: string;
  completedTopics: number;
  totalTopics: number;
  progressPercent: number;
  status: ModuleComputedStatus;
}

interface TopicGraphNodeData extends Record<string, unknown> {
  topicId: string;
  code: string;
  moduleCode: string;
  title: string;
  status: TopicStatus;
  prerequisiteCount: number;
  externalPrerequisiteCount: number;
  hasPublishedContent: boolean;
  isSelected: boolean;
  highlightRole: "selected" | "upstream" | "downstream" | "dimmed" | "normal";
}

type ModuleHeaderNode = Node<ModuleHeaderNodeData, "moduleHeader">;
type TopicGraphNode = Node<TopicGraphNodeData, "topicNode">;
type RoadmapFlowNode = ModuleHeaderNode | TopicGraphNode;

const FULL_COLUMN_WIDTH = 310;
const FULL_NODE_WIDTH = 256;
const MODULE_HEADER_Y = 20;
const TOPIC_START_Y = 128;
const TOPIC_VERTICAL_GAP = 132;

const FOCUS_COLUMN_WIDTH = 336;
const FOCUS_NODE_WIDTH = 276;
const FOCUS_ROW_GAP = 148;

function ModuleHeaderNodeComponent({ data }: NodeProps<ModuleHeaderNode>) {
  const statusMeta = MODULE_STATUS_META[data.status];

  return (
    <div
      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5"
      style={{ width: FULL_NODE_WIDTH }}
    >
      <div className="flex items-center justify-between gap-2">
        <Badge variant="accent" className="font-mono">
          {data.code}
        </Badge>
        <Badge variant={statusMeta.variant}>{data.progressPercent}%</Badge>
      </div>
      <p className="mt-1.5 line-clamp-2 text-xs font-semibold leading-snug text-[var(--text-primary)]">
        {data.title}
      </p>
      <p className="mt-1 text-[10px] text-[var(--text-muted)]">
        {data.completedTopics}/{data.totalTopics} tópicos concluídos
      </p>
    </div>
  );
}

function TopicGraphNodeComponent({ data }: NodeProps<TopicGraphNode>) {
  const meta = TOPIC_STATUS_META[data.status];
  const Icon = meta.icon;

  const isDimmed = data.highlightRole === "dimmed";
  const isHighlighted =
    data.highlightRole === "selected" ||
    data.highlightRole === "upstream" ||
    data.highlightRole === "downstream";

  const borderColor = data.isSelected
    ? "var(--accent-cyan)"
    : data.highlightRole === "upstream"
      ? "var(--status-warning)"
      : data.highlightRole === "downstream"
        ? "var(--accent-primary)"
        : meta.borderColor;

  return (
    <div
      className="cursor-pointer rounded-xl border px-4 py-3.5 transition-opacity"
      style={{
        width: FOCUS_NODE_WIDTH,
        backgroundColor: meta.bgColor,
        borderColor,
        borderWidth: data.isSelected ? 2 : 1,
        opacity: isDimmed ? 0.35 : 1,
        boxShadow: isHighlighted ? "0 0 0 1px rgba(56, 189, 248, 0.25)" : "none",
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-0 !bg-[var(--border-strong)]"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5">
          <span className="font-mono text-xs font-bold text-[var(--accent-cyan)]">
            {data.code}
          </span>
          {data.hasPublishedContent ? (
            <span
              title="Conteúdo de estudo publicado"
              className="inline-flex items-center gap-0.5 rounded bg-[var(--status-success-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--status-success)]"
            >
              <BookOpen aria-hidden="true" className="h-2.5 w-2.5" />
              <span>Conteúdo</span>
            </span>
          ) : null}
        </div>
        <span
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium"
          style={{ color: meta.textColor }}
        >
          <Icon aria-hidden="true" className="h-3 w-3 shrink-0" />
          <span>{meta.shortLabel}</span>
        </span>
      </div>

      <p className="mt-2 line-clamp-2 text-xs font-semibold leading-snug text-[var(--text-primary)]">
        {data.title}
      </p>

      <div className="mt-2.5 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
        <span>{data.moduleCode}</span>
        <span>
          {data.prerequisiteCount === 0
            ? "Tópico inicial"
            : data.externalPrerequisiteCount > 0
              ? `${data.prerequisiteCount} pré-req. (${data.externalPrerequisiteCount} ext.)`
              : `${data.prerequisiteCount} pré-req.`}
        </span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-0 !bg-[var(--accent-primary)]"
      />
    </div>
  );
}

const NODE_TYPES = {
  moduleHeader: ModuleHeaderNodeComponent,
  topicNode: TopicGraphNodeComponent,
};

type GraphScope = "stage" | "full";

interface GraphRoadmapViewProps {
  viewModel: RoadmapViewModel;
  selectedTopicId: string | null;
  focusedModuleId: string | null;
  onFocusModule: (moduleId: string) => void;
  onSelectTopic: (topicId: string) => void;
  publishedTopicIds?: readonly string[];
}

/**
 * Builds a clean, spacious left-to-right DAG containing ONLY the topics and
 * internal edges of the currently focused stage — eliminating cross-stage
 * edge clutter while preserving upstream/downstream path inspection.
 */
export function buildFocusedStageGraphElements(
  viewModel: RoadmapViewModel,
  focusedModule: ModuleViewModel,
  selectedTopicId: string | null,
  publishedTopicIds: readonly string[] = [],
): {
  nodes: TopicGraphNode[];
  edges: Edge[];
  upstreamCount: number;
  downstreamCount: number;
} {
  const publishedSet = new Set(publishedTopicIds);
  const stageTopicIds = new Set(focusedModule.topics.map((t) => t.topic.id));

  const internalDeps = viewModel.dependencies.filter(
    (dep) =>
      stageTopicIds.has(dep.topic_id) && stageTopicIds.has(dep.prerequisite_topic_id),
  );

  const upstreamSet = selectedTopicId
    ? getUpstreamAncestors(selectedTopicId, viewModel.dependencies)
    : new Set<string>();
  const downstreamSet = selectedTopicId
    ? getDownstreamDescendants(selectedTopicId, viewModel.dependencies)
    : new Set<string>();

  // Compute internal topological column depth for each topic inside this stage
  const internalPrereqs = new Map<string, string[]>();
  for (const t of focusedModule.topics) {
    internalPrereqs.set(t.topic.id, []);
  }
  for (const dep of internalDeps) {
    internalPrereqs.get(dep.topic_id)?.push(dep.prerequisite_topic_id);
  }

  const depthByTopicId = new Map<string, number>();
  const visiting = new Set<string>();

  const computeDepth = (topicId: string): number => {
    const cached = depthByTopicId.get(topicId);
    if (cached !== undefined) return cached;
    if (visiting.has(topicId)) return 0;

    visiting.add(topicId);
    const prereqs = internalPrereqs.get(topicId) ?? [];
    let depth = 0;
    for (const p of prereqs) {
      depth = Math.max(depth, computeDepth(p) + 1);
    }
    visiting.delete(topicId);
    depthByTopicId.set(topicId, depth);
    return depth;
  };

  const columns = new Map<number, typeof focusedModule.topics>();
  for (const topicVm of focusedModule.topics) {
    const depth = computeDepth(topicVm.topic.id);
    const list = columns.get(depth) ?? [];
    list.push(topicVm);
    columns.set(depth, list);
  }

  const maxColHeight = Math.max(
    1,
    ...Array.from(columns.values()).map((col) => col.length),
  );
  const totalHeight = maxColHeight * FOCUS_ROW_GAP;

  const nodes: TopicGraphNode[] = [];
  for (const [colIdx, colTopics] of Array.from(columns.entries()).sort(
    ([a], [b]) => a - b,
  )) {
    const colHeight = colTopics.length * FOCUS_ROW_GAP;
    const startY = Math.max(24, Math.round((totalHeight - colHeight) / 2) + 24);

    colTopics.forEach((topicVm, rowIdx) => {
      let highlightRole: TopicGraphNodeData["highlightRole"] = "normal";
      if (selectedTopicId && stageTopicIds.has(selectedTopicId)) {
        if (topicVm.topic.id === selectedTopicId) {
          highlightRole = "selected";
        } else if (upstreamSet.has(topicVm.topic.id)) {
          highlightRole = "upstream";
        } else if (downstreamSet.has(topicVm.topic.id)) {
          highlightRole = "downstream";
        } else {
          highlightRole = "dimmed";
        }
      }

      const externalPrereqCount = topicVm.prerequisites.filter(
        (p) => !stageTopicIds.has(p.id),
      ).length;

      nodes.push({
        id: topicVm.topic.id,
        type: "topicNode",
        position: {
          x: colIdx * FOCUS_COLUMN_WIDTH + 24,
          y: startY + rowIdx * FOCUS_ROW_GAP,
        },
        draggable: false,
        connectable: false,
        data: {
          topicId: topicVm.topic.id,
          code: topicVm.topic.code,
          moduleCode: topicVm.moduleCode,
          title: topicVm.topic.title,
          status: topicVm.status,
          prerequisiteCount: topicVm.prerequisites.length,
          externalPrerequisiteCount: externalPrereqCount,
          hasPublishedContent: publishedSet.has(topicVm.topic.id),
          isSelected: selectedTopicId === topicVm.topic.id,
          highlightRole,
        },
      });
    });
  }

  const edges: Edge[] = internalDeps.map((dep) => {
    const sourceTopic = viewModel.topicsById[dep.prerequisite_topic_id];
    const sourceCompleted = sourceTopic?.status === "completed";

    const isUpstreamEdge =
      Boolean(selectedTopicId) &&
      (dep.topic_id === selectedTopicId || upstreamSet.has(dep.topic_id)) &&
      (upstreamSet.has(dep.prerequisite_topic_id) ||
        dep.prerequisite_topic_id === selectedTopicId);

    const isDownstreamEdge =
      Boolean(selectedTopicId) &&
      (dep.prerequisite_topic_id === selectedTopicId ||
        downstreamSet.has(dep.prerequisite_topic_id)) &&
      downstreamSet.has(dep.topic_id);

    const isOnSelectedPath = isUpstreamEdge || isDownstreamEdge;
    const stroke = isUpstreamEdge
      ? "#f59e0b"
      : isDownstreamEdge
        ? "#38bdf8"
        : sourceCompleted
          ? "#22c55e"
          : "#38bdf8";

    return {
      id: dep.id,
      source: dep.prerequisite_topic_id,
      target: dep.topic_id,
      type: "smoothstep",
      animated: isDownstreamEdge,
      style: {
        stroke,
        strokeWidth: isOnSelectedPath ? 2.4 : 1.6,
        opacity:
          selectedTopicId && stageTopicIds.has(selectedTopicId) && !isOnSelectedPath
            ? 0.25
            : 0.9,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 15,
        height: 15,
        color: stroke,
      },
    };
  });

  return {
    nodes,
    edges,
    upstreamCount: upstreamSet.size,
    downstreamCount: downstreamSet.size,
  };
}

/**
 * Full-roadmap React Flow layout (optional overview toggle).
 */
export function buildGraphElements(
  viewModel: RoadmapViewModel,
  selectedTopicId: string | null,
  publishedTopicIds: readonly string[] = [],
): {
  nodes: RoadmapFlowNode[];
  edges: Edge[];
  upstreamCount: number;
  downstreamCount: number;
} {
  const publishedSet = new Set(publishedTopicIds);
  const upstreamSet = selectedTopicId
    ? getUpstreamAncestors(selectedTopicId, viewModel.dependencies)
    : new Set<string>();
  const downstreamSet = selectedTopicId
    ? getDownstreamDescendants(selectedTopicId, viewModel.dependencies)
    : new Set<string>();

  const nodes: RoadmapFlowNode[] = [];

  viewModel.modules.forEach((modVm, colIdx) => {
    const x = colIdx * FULL_COLUMN_WIDTH + 24;
    const stageTopicIds = new Set(modVm.topics.map((t) => t.topic.id));

    nodes.push({
      id: `module-${modVm.module.id}`,
      type: "moduleHeader",
      position: { x, y: MODULE_HEADER_Y },
      draggable: false,
      selectable: false,
      connectable: false,
      data: {
        code: modVm.module.code,
        title: modVm.module.title,
        completedTopics: modVm.completedTopics,
        totalTopics: modVm.totalActiveTopics,
        progressPercent: modVm.progressPercent,
        status: modVm.status,
      },
    });

    modVm.topics.forEach((topicVm, rowIdx) => {
      const y = TOPIC_START_Y + rowIdx * TOPIC_VERTICAL_GAP;
      let highlightRole: TopicGraphNodeData["highlightRole"] = "normal";
      if (selectedTopicId) {
        if (topicVm.topic.id === selectedTopicId) {
          highlightRole = "selected";
        } else if (upstreamSet.has(topicVm.topic.id)) {
          highlightRole = "upstream";
        } else if (downstreamSet.has(topicVm.topic.id)) {
          highlightRole = "downstream";
        } else {
          highlightRole = "dimmed";
        }
      }

      const externalPrereqCount = topicVm.prerequisites.filter(
        (p) => !stageTopicIds.has(p.id),
      ).length;

      nodes.push({
        id: topicVm.topic.id,
        type: "topicNode",
        position: { x, y },
        draggable: false,
        connectable: false,
        data: {
          topicId: topicVm.topic.id,
          code: topicVm.topic.code,
          moduleCode: topicVm.moduleCode,
          title: topicVm.topic.title,
          status: topicVm.status,
          prerequisiteCount: topicVm.prerequisites.length,
          externalPrerequisiteCount: externalPrereqCount,
          hasPublishedContent: publishedSet.has(topicVm.topic.id),
          isSelected: selectedTopicId === topicVm.topic.id,
          highlightRole,
        },
      });
    });
  });

  const edges: Edge[] = viewModel.dependencies.map((dep) => {
    const sourceTopic = viewModel.topicsById[dep.prerequisite_topic_id];
    const sourceCompleted = sourceTopic?.status === "completed";

    const isUpstreamEdge =
      Boolean(selectedTopicId) &&
      (dep.topic_id === selectedTopicId || upstreamSet.has(dep.topic_id)) &&
      (upstreamSet.has(dep.prerequisite_topic_id) ||
        dep.prerequisite_topic_id === selectedTopicId);

    const isDownstreamEdge =
      Boolean(selectedTopicId) &&
      (dep.prerequisite_topic_id === selectedTopicId ||
        downstreamSet.has(dep.prerequisite_topic_id)) &&
      downstreamSet.has(dep.topic_id);

    const isOnSelectedPath = isUpstreamEdge || isDownstreamEdge;

    const stroke = isUpstreamEdge
      ? "#f59e0b"
      : isDownstreamEdge
        ? "#38bdf8"
        : sourceCompleted
          ? "#22c55e"
          : "#334155";

    return {
      id: dep.id,
      source: dep.prerequisite_topic_id,
      target: dep.topic_id,
      type: "smoothstep",
      animated: isDownstreamEdge,
      style: {
        stroke,
        strokeWidth: isOnSelectedPath ? 2.2 : 1.3,
        opacity: selectedTopicId && !isOnSelectedPath ? 0.16 : 0.9,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 14,
        height: 14,
        color: stroke,
      },
    };
  });

  return {
    nodes,
    edges,
    upstreamCount: upstreamSet.size,
    downstreamCount: downstreamSet.size,
  };
}

export function GraphRoadmapView({
  viewModel,
  selectedTopicId,
  focusedModuleId,
  onFocusModule,
  onSelectTopic,
  publishedTopicIds = [],
}: GraphRoadmapViewProps) {
  const [scope, setScope] = useState<GraphScope>("stage");

  const resolvedFocusedModule = useMemo(() => {
    if (focusedModuleId) {
      const match = viewModel.modules.find((m) => m.module.id === focusedModuleId);
      if (match) return match;
    }
    if (selectedTopicId) {
      const topicVm = viewModel.topicsById[selectedTopicId];
      if (topicVm) {
        const match = viewModel.modules.find(
          (m) => m.module.id === topicVm.topic.module_id,
        );
        if (match) return match;
      }
    }
    return viewModel.modules[0] ?? null;
  }, [viewModel.modules, viewModel.topicsById, focusedModuleId, selectedTopicId]);

  const stageGraph = useMemo(
    () =>
      deriveStageDependencyGraph(
        viewModel.modules.map((m) => m.module),
        Object.values(viewModel.topicsById).map((t) => t.topic),
        viewModel.dependencies,
      ),
    [viewModel.modules, viewModel.topicsById, viewModel.dependencies],
  );

  // Compute deterministic coordinates for the Level 1 Macro SVG Map
  const macroLayout = useMemo(() => {
    const nodeW = 156;
    const nodeH = 92;
    const colGap = 186;
    const rowGap = 114;
    const padX = 20;
    const padY = 24;

    const modulesByLayer = new Map<number, ModuleViewModel[]>();
    for (const modVm of viewModel.modules) {
      const layer = stageGraph.layerByModuleId.get(modVm.module.id) ?? 0;
      const list = modulesByLayer.get(layer) ?? [];
      list.push(modVm);
      modulesByLayer.set(layer, list);
    }

    const maxRowsInAnyLayer = Math.max(
      1,
      ...Array.from(modulesByLayer.values()).map((col) => col.length),
    );
    const canvasHeight = padY * 2 + (maxRowsInAnyLayer - 1) * rowGap + nodeH;
    const canvasWidth = padX * 2 + stageGraph.maxLayer * colGap + nodeW;

    const positions = new Map<string, { x: number; y: number }>();
    for (const [layer, mods] of modulesByLayer.entries()) {
      const colHeight = (mods.length - 1) * rowGap + nodeH;
      const startY = Math.round((canvasHeight - colHeight) / 2);
      mods.forEach((modVm, idx) => {
        positions.set(modVm.module.id, {
          x: padX + layer * colGap,
          y: startY + idx * rowGap,
        });
      });
    }

    return { nodeW, nodeH, canvasWidth, canvasHeight, positions };
  }, [viewModel.modules, stageGraph]);

  const externalEntryTopics = useMemo(() => {
    if (!resolvedFocusedModule) return [];
    const stageTopicIds = new Set(resolvedFocusedModule.topics.map((t) => t.topic.id));
    const uniquePrereqs = new Map<
      string,
      { id: string; code: string; title: string; met: boolean }
    >();

    for (const topicVm of resolvedFocusedModule.topics) {
      for (const prereq of topicVm.prerequisites) {
        if (!stageTopicIds.has(prereq.id) && !uniquePrereqs.has(prereq.id)) {
          uniquePrereqs.set(prereq.id, {
            id: prereq.id,
            code: prereq.code,
            title: prereq.title,
            met: prereq.met,
          });
        }
      }
    }

    return Array.from(uniquePrereqs.values()).sort((a, b) =>
      a.code.localeCompare(b.code, "pt-BR", { numeric: true }),
    );
  }, [resolvedFocusedModule]);

  const graphData = useMemo(() => {
    if (scope === "stage" && resolvedFocusedModule) {
      return buildFocusedStageGraphElements(
        viewModel,
        resolvedFocusedModule,
        selectedTopicId,
        publishedTopicIds,
      );
    }
    return buildGraphElements(viewModel, selectedTopicId, publishedTopicIds);
  }, [scope, resolvedFocusedModule, viewModel, selectedTopicId, publishedTopicIds]);

  const selectedTopic = selectedTopicId
    ? (viewModel.topicsById[selectedTopicId] ?? null)
    : null;

  if (viewModel.summary.totalTopics === 0) {
    return (
      <Card>
        <CardContent className="py-10">
          <EmptyState
            icon={<Layers aria-hidden="true" className="h-5 w-5" />}
            title="Nenhum tópico para renderizar no grafo"
            description="Adicione etapas e tópicos em Gerenciar Estrutura para visualizar o grafo de dependências."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Nível 1: Mapa Macro das Etapas (redução transitiva sem cruzamentos) */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)] sm:text-base">
              Nível 1 — Mapa Macro das {viewModel.modules.length} Etapas
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Fluxo macro reduzido ({stageGraph.macroEdges.length} conexões diretas, sem
              emaranhado visual). Selecione uma etapa para focar o grafo interno abaixo.
            </p>
          </div>
          <Badge variant="accent" className="w-fit font-mono">
            Clique em uma etapa para focar
          </Badge>
        </div>

        <div className="mt-4 overflow-x-auto pb-1">
          <div className="min-w-[660px]">
            <svg
              viewBox={`0 0 ${macroLayout.canvasWidth} ${macroLayout.canvasHeight}`}
              className="h-auto w-full"
              role="img"
              aria-label="Mapa macro de dependências entre etapas do roadmap"
            >
              <defs>
                <marker
                  id="soc-macro-arrow-cyan"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                </marker>
                <marker
                  id="soc-macro-arrow-green"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#22c55e" />
                </marker>
              </defs>

              {stageGraph.macroEdges.map((edge) => {
                const a = macroLayout.positions.get(edge.fromModuleId);
                const b = macroLayout.positions.get(edge.toModuleId);
                if (!a || !b) return null;

                const fromMod = viewModel.modules.find(
                  (m) => m.module.id === edge.fromModuleId,
                );
                const completed = fromMod?.status === "completed";

                const x1 = a.x + macroLayout.nodeW;
                const y1 = a.y + macroLayout.nodeH / 2;
                const x2 = b.x;
                const y2 = b.y + macroLayout.nodeH / 2;
                const midX = (x1 + x2) / 2;

                return (
                  <path
                    key={`${edge.fromModuleId}-${edge.toModuleId}`}
                    d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={completed ? "#22c55e" : "#38bdf8"}
                    strokeWidth={2}
                    strokeOpacity={0.72}
                    markerEnd={
                      completed
                        ? "url(#soc-macro-arrow-green)"
                        : "url(#soc-macro-arrow-cyan)"
                    }
                  />
                );
              })}

              {viewModel.modules.map((modVm) => {
                const pos = macroLayout.positions.get(modVm.module.id);
                if (!pos) return null;
                const isFocused = resolvedFocusedModule?.module.id === modVm.module.id;
                const borderColor = isFocused
                  ? "#38bdf8"
                  : modVm.status === "completed"
                    ? "#22c55e"
                    : "#273a5c";
                const fillColor = isFocused ? "#12233f" : "#141f35";

                return (
                  <g
                    key={modVm.module.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Focar ${modVm.module.code} — ${modVm.module.title}`}
                    aria-pressed={isFocused}
                    onClick={() => {
                      onFocusModule(modVm.module.id);
                      setScope("stage");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onFocusModule(modVm.module.id);
                        setScope("stage");
                      }
                    }}
                    style={{ cursor: "pointer" }}
                  >
                    <rect
                      x={pos.x}
                      y={pos.y}
                      width={macroLayout.nodeW}
                      height={macroLayout.nodeH}
                      rx={12}
                      fill={fillColor}
                      stroke={borderColor}
                      strokeWidth={isFocused ? 2.2 : 1.2}
                    />
                    <text
                      x={pos.x + 12}
                      y={pos.y + 22}
                      fill="#38bdf8"
                      fontSize={12}
                      fontFamily="ui-monospace, monospace"
                      fontWeight={700}
                    >
                      {modVm.module.code}
                    </text>
                    <text
                      x={pos.x + macroLayout.nodeW - 12}
                      y={pos.y + 22}
                      textAnchor="end"
                      fill="#94a3b8"
                      fontSize={12}
                      fontFamily="ui-monospace, monospace"
                    >
                      {modVm.progressPercent}%
                    </text>
                    <foreignObject
                      x={pos.x + 10}
                      y={pos.y + 28}
                      width={macroLayout.nodeW - 20}
                      height={40}
                    >
                      <div
                        style={{
                          color: "#f1f5f9",
                          fontSize: "11px",
                          lineHeight: 1.25,
                          fontWeight: 600,
                          overflow: "hidden",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                        }}
                      >
                        {modVm.module.title}
                      </div>
                    </foreignObject>
                    <text x={pos.x + 12} y={pos.y + 82} fill="#64748b" fontSize={11}>
                      {modVm.completedTopics}/{modVm.totalActiveTopics} tópicos
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </Card>

      {/* Nível 2: Barra de escopo, entradas externas e legenda */}
      <Card className="space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent" className="font-mono">
                {scope === "stage" && resolvedFocusedModule
                  ? `Nível 2 · Foco em ${resolvedFocusedModule.module.code}`
                  : "Visão Completa do Grafo"}
              </Badge>
              <span className="text-xs text-[var(--text-muted)]">
                {scope === "stage" && resolvedFocusedModule
                  ? `${resolvedFocusedModule.totalActiveTopics} tópicos nesta etapa`
                  : `${viewModel.summary.totalTopics} tópicos · ${viewModel.dependencies.length} dependências`}
              </span>
            </div>
            {scope === "stage" && resolvedFocusedModule ? (
              <h3 className="text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                {resolvedFocusedModule.module.title}
              </h3>
            ) : null}
          </div>

          <div
            role="group"
            aria-label="Escopo da visualização gráfica"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              aria-pressed={scope === "stage"}
              onClick={() => setScope("stage")}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                scope === "stage"
                  ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Focus aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Foco na etapa</span>
            </button>

            <button
              type="button"
              aria-pressed={scope === "full"}
              onClick={() => setScope("full")}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                scope === "full"
                  ? "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Maximize2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Grafo completo</span>
            </button>
          </div>
        </div>

        {/* Entradas vindas de etapas anteriores (modo foco) */}
        {scope === "stage" ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              Entradas de etapas anteriores:
            </span>
            {externalEntryTopics.length === 0 ? (
              <span className="text-[var(--accent-cyan)]">
                Nenhuma (etapa inicial da formação)
              </span>
            ) : (
              externalEntryTopics.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onSelectTopic(entry.id)}
                  title={entry.title}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-primary)] transition-colors hover:border-[var(--border-accent)]"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: entry.met
                        ? "var(--status-success)"
                        : "var(--status-warning)",
                    }}
                  />
                  <span>{entry.code}</span>
                </button>
              ))
            )}
          </div>
        ) : null}

        {/* Legenda acessível dos 5 estados + resumo da cadeia selecionada */}
        <div className="flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            aria-label="Legenda dos estados dos tópicos"
            className="flex flex-wrap items-center gap-3 text-xs"
          >
            {(
              [
                "available",
                "in_progress",
                "awaiting_assessment",
                "completed",
                "locked",
              ] as const
            ).map((statusKey) => {
              const meta = TOPIC_STATUS_META[statusKey];
              const Icon = meta.icon;
              return (
                <span
                  key={statusKey}
                  className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]"
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: meta.dotColor }}
                  />
                  <Icon
                    aria-hidden="true"
                    className="h-3.5 w-3.5"
                    style={{ color: meta.textColor }}
                  />
                  <span>{meta.label}</span>
                </span>
              );
            })}
          </div>

          {selectedTopic ? (
            <div className="inline-flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
              <GitBranch
                aria-hidden="true"
                className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
              />
              <span>
                Caminho de{" "}
                <strong className="font-mono text-[var(--text-primary)]">
                  {selectedTopic.topic.code}
                </strong>
                : {graphData.upstreamCount} pré-requisito(s) na cadeia ·{" "}
                {graphData.downstreamCount} desbloqueio(s) à frente
              </span>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              Selecione qualquer nó para destacar pré-requisitos (âmbar) e desbloqueios
              (azul-ciano).
            </p>
          )}
        </div>
      </Card>

      {/* Canvas React Flow */}
      <Card className="soc-flow-canvas overflow-hidden">
        <div
          aria-label="Visualização gráfica do roadmap"
          className="h-[520px] w-full sm:h-[580px]"
        >
          <ReactFlow
            key={`${scope}-${resolvedFocusedModule?.module.id ?? "all"}`}
            nodes={graphData.nodes}
            edges={graphData.edges}
            nodeTypes={NODE_TYPES}
            onNodeClick={(_event, node) => {
              if (node.type === "topicNode") {
                onSelectTopic(node.id);
              }
            }}
            fitView
            fitViewOptions={{ padding: 0.16, maxZoom: 1 }}
            minZoom={0.25}
            maxZoom={1.5}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={22}
              size={1.2}
              color="#1b2840"
            />
            <Controls showInteractive={false} />
            <MiniMap
              pannable
              zoomable
              nodeColor={(node) => {
                if (node.type === "moduleHeader") return "#1e293b";
                const data = node.data as TopicGraphNodeData;
                if (data.status === "completed") return "#22c55e";
                if (data.status === "in_progress") return "#0ea5e9";
                if (data.status === "awaiting_assessment") return "#f59e0b";
                if (data.status === "available") return "#38bdf8";
                return "#475569";
              }}
              maskColor="rgba(7, 12, 22, 0.72)"
            />
          </ReactFlow>
        </div>
      </Card>
    </div>
  );
}
