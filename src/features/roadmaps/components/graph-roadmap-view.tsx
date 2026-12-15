"use client";

import { useMemo } from "react";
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
import { GitBranch, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  getDownstreamDescendants,
  getUpstreamAncestors,
} from "@/features/roadmaps/domain/dag";
import type {
  ModuleComputedStatus,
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
  isSelected: boolean;
  highlightRole: "selected" | "upstream" | "downstream" | "dimmed" | "normal";
}

type ModuleHeaderNode = Node<ModuleHeaderNodeData, "moduleHeader">;
type TopicGraphNode = Node<TopicGraphNodeData, "topicNode">;
type RoadmapFlowNode = ModuleHeaderNode | TopicGraphNode;

const COLUMN_WIDTH = 310;
const NODE_WIDTH = 248;
const MODULE_HEADER_Y = 20;
const TOPIC_START_Y = 128;
const TOPIC_VERTICAL_GAP = 124;

function ModuleHeaderNodeComponent({ data }: NodeProps<ModuleHeaderNode>) {
  const statusMeta = MODULE_STATUS_META[data.status];

  return (
    <div
      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5"
      style={{ width: NODE_WIDTH }}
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
      className="cursor-pointer rounded-xl border px-3.5 py-3 transition-opacity"
      style={{
        width: NODE_WIDTH,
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
        <span className="font-mono text-[11px] font-semibold text-[var(--accent-cyan)]">
          {data.code}
        </span>
        <span
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium"
          style={{ color: meta.textColor }}
        >
          <Icon aria-hidden="true" className="h-3 w-3 shrink-0" />
          <span>{meta.shortLabel}</span>
        </span>
      </div>

      <p className="mt-1.5 line-clamp-2 text-xs font-medium leading-snug text-[var(--text-primary)]">
        {data.title}
      </p>

      <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
        <span>{data.moduleCode}</span>
        <span>
          {data.prerequisiteCount === 0
            ? "Tópico inicial"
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

interface GraphRoadmapViewProps {
  viewModel: RoadmapViewModel;
  selectedTopicId: string | null;
  onSelectTopic: (topicId: string) => void;
}

export function buildGraphElements(
  viewModel: RoadmapViewModel,
  selectedTopicId: string | null,
): {
  nodes: RoadmapFlowNode[];
  edges: Edge[];
  upstreamCount: number;
  downstreamCount: number;
} {
  const upstreamSet = selectedTopicId
    ? getUpstreamAncestors(selectedTopicId, viewModel.dependencies)
    : new Set<string>();
  const downstreamSet = selectedTopicId
    ? getDownstreamDescendants(selectedTopicId, viewModel.dependencies)
    : new Set<string>();

  const nodes: RoadmapFlowNode[] = [];

  viewModel.modules.forEach((modVm, colIdx) => {
    const x = colIdx * COLUMN_WIDTH + 24;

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
  onSelectTopic,
}: GraphRoadmapViewProps) {
  const { nodes, edges, upstreamCount, downstreamCount } = useMemo(
    () => buildGraphElements(viewModel, selectedTopicId),
    [viewModel, selectedTopicId],
  );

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
            description="Adicione módulos e tópicos em Gerenciar Estrutura para visualizar o grafo de dependências."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {/* Legenda de estados + destaque do caminho selecionado */}
      <Card className="p-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
                : {upstreamCount} pré-requisito(s) na cadeia · {downstreamCount}{" "}
                desbloqueio(s) à frente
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
          className="h-[580px] w-full sm:h-[640px]"
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            onNodeClick={(_event, node) => {
              if (node.type === "topicNode") {
                onSelectTopic(node.id);
              }
            }}
            fitView
            fitViewOptions={{ padding: 0.14, maxZoom: 0.95 }}
            minZoom={0.22}
            maxZoom={1.45}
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
