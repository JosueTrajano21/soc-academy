import type { TopicDependencyRecord, TopicRecord } from "./types";

export interface DependencyEdge {
  topic_id: string;
  prerequisite_topic_id: string;
}

export interface AdjacencyMaps {
  prereqsByTopic: Map<string, string[]>;
  dependentsByTopic: Map<string, string[]>;
}

export interface CycleDetectionResult {
  hasCycle: boolean;
  cyclePath: string[];
}

export interface EdgeValidationResult {
  valid: boolean;
  reason?: "self_loop" | "unknown_node" | "duplicate" | "cycle";
  message?: string;
  cyclePath?: string[];
}

export interface TopologicalSortResult {
  orderedIds: string[];
  hasCycle: boolean;
  remainingIds: string[];
}

export interface ArchiveValidationResult {
  allowed: boolean;
  blockingDependentIds: string[];
  message?: string;
}

/**
 * Builds deterministic adjacency maps restricted to the provided active node IDs.
 * Direction: prerequisite_topic_id -> topic_id (dependency flows from prereq to dependent).
 */
export function buildAdjacencyMaps(
  activeTopicIds: readonly string[],
  edges: readonly DependencyEdge[],
): AdjacencyMaps {
  const activeSet = new Set(activeTopicIds);
  const prereqsByTopic = new Map<string, string[]>();
  const dependentsByTopic = new Map<string, string[]>();

  for (const id of activeTopicIds) {
    prereqsByTopic.set(id, []);
    dependentsByTopic.set(id, []);
  }

  for (const edge of edges) {
    if (!activeSet.has(edge.topic_id) || !activeSet.has(edge.prerequisite_topic_id)) {
      continue;
    }

    const prereqs = prereqsByTopic.get(edge.topic_id)!;
    if (!prereqs.includes(edge.prerequisite_topic_id)) {
      prereqs.push(edge.prerequisite_topic_id);
    }

    const dependents = dependentsByTopic.get(edge.prerequisite_topic_id)!;
    if (!dependents.includes(edge.topic_id)) {
      dependents.push(edge.topic_id);
    }
  }

  return { prereqsByTopic, dependentsByTopic };
}

/**
 * Detects whether a directed graph contains any cycle using three-color DFS
 * and returns a representative cycle path when found.
 */
export function detectCycle(
  topicIds: readonly string[],
  edges: readonly DependencyEdge[],
): CycleDetectionResult {
  const { dependentsByTopic } = buildAdjacencyMaps(topicIds, edges);
  const state = new Map<string, "unvisited" | "visiting" | "visited">();
  const stack: string[] = [];

  for (const id of topicIds) {
    state.set(id, "unvisited");
  }

  const dfs = (nodeId: string): string[] | null => {
    state.set(nodeId, "visiting");
    stack.push(nodeId);

    const neighbors = dependentsByTopic.get(nodeId) ?? [];
    for (const nextId of neighbors) {
      const nextState = state.get(nextId);
      if (nextState === "visiting") {
        const cycleStart = stack.indexOf(nextId);
        return [...stack.slice(cycleStart), nextId];
      }
      if (nextState === "unvisited") {
        const found = dfs(nextId);
        if (found) {
          return found;
        }
      }
    }

    stack.pop();
    state.set(nodeId, "visited");
    return null;
  };

  for (const id of topicIds) {
    if (state.get(id) === "unvisited") {
      const cyclePath = dfs(id);
      if (cyclePath) {
        return { hasCycle: true, cyclePath };
      }
    }
  }

  return { hasCycle: false, cyclePath: [] };
}

/**
 * Validates whether adding a candidate edge (prerequisite_topic_id -> topic_id)
 * preserves DAG invariants: no self-loops, valid active nodes, no duplicate, no cycles.
 */
export function validateEdgeAddition(
  activeTopicIds: readonly string[],
  existingEdges: readonly DependencyEdge[],
  candidate: DependencyEdge,
): EdgeValidationResult {
  if (candidate.topic_id === candidate.prerequisite_topic_id) {
    return {
      valid: false,
      reason: "self_loop",
      message: "Um tópico não pode depender de si mesmo.",
    };
  }

  const activeSet = new Set(activeTopicIds);
  if (
    !activeSet.has(candidate.topic_id) ||
    !activeSet.has(candidate.prerequisite_topic_id)
  ) {
    return {
      valid: false,
      reason: "unknown_node",
      message: "Tópico ou pré-requisito não encontrado ou arquivado.",
    };
  }

  const isDuplicate = existingEdges.some(
    (edge) =>
      edge.topic_id === candidate.topic_id &&
      edge.prerequisite_topic_id === candidate.prerequisite_topic_id,
  );
  if (isDuplicate) {
    return {
      valid: false,
      reason: "duplicate",
      message: "Essa dependência já está cadastrada.",
    };
  }

  const cycleResult = detectCycle(activeTopicIds, [...existingEdges, candidate]);
  if (cycleResult.hasCycle) {
    return {
      valid: false,
      reason: "cycle",
      message:
        "Dependência circular detectada: essa ligação criaria um ciclo no grafo de tópicos.",
      cyclePath: cycleResult.cyclePath,
    };
  }

  return { valid: true };
}

/**
 * Deterministic Kahn's topological sort for active topics.
 * Ties among zero-in-degree nodes are broken by module sort order, topic sort order, code, and ID.
 */
export function topologicalSortTopics(
  topics: readonly Pick<TopicRecord, "id" | "module_id" | "sort_order" | "code">[],
  edges: readonly DependencyEdge[],
  moduleSortOrderById?: ReadonlyMap<string, number>,
): TopologicalSortResult {
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const activeIds = topics.map((t) => t.id);
  const { prereqsByTopic, dependentsByTopic } = buildAdjacencyMaps(activeIds, edges);

  const inDegree = new Map<string, number>();
  for (const id of activeIds) {
    inDegree.set(id, (prereqsByTopic.get(id) ?? []).length);
  }

  const compareIds = (aId: string, bId: string): number => {
    const a = topicById.get(aId)!;
    const b = topicById.get(bId)!;
    const modA = moduleSortOrderById?.get(a.module_id) ?? 0;
    const modB = moduleSortOrderById?.get(b.module_id) ?? 0;
    if (modA !== modB) return modA - modB;
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    const codeCmp = a.code.localeCompare(b.code, "pt-BR", { numeric: true });
    if (codeCmp !== 0) return codeCmp;
    return a.id.localeCompare(b.id);
  };

  const ready: string[] = activeIds.filter((id) => (inDegree.get(id) ?? 0) === 0);
  ready.sort(compareIds);

  const orderedIds: string[] = [];

  while (ready.length > 0) {
    const current = ready.shift()!;
    orderedIds.push(current);

    const dependents = dependentsByTopic.get(current) ?? [];
    let added = false;
    for (const depId of dependents) {
      const nextDegree = (inDegree.get(depId) ?? 0) - 1;
      inDegree.set(depId, nextDegree);
      if (nextDegree === 0) {
        ready.push(depId);
        added = true;
      }
    }

    if (added) {
      ready.sort(compareIds);
    }
  }

  const remainingIds = activeIds
    .filter((id) => !orderedIds.includes(id))
    .sort(compareIds);

  return {
    orderedIds,
    hasCycle: remainingIds.length > 0,
    remainingIds,
  };
}

export function getPrerequisiteIds(
  topicId: string,
  edges: readonly DependencyEdge[],
): string[] {
  return edges
    .filter((edge) => edge.topic_id === topicId)
    .map((edge) => edge.prerequisite_topic_id);
}

export function getDependentIds(
  topicId: string,
  edges: readonly DependencyEdge[],
): string[] {
  return edges
    .filter((edge) => edge.prerequisite_topic_id === topicId)
    .map((edge) => edge.topic_id);
}

/**
 * Collects all transitive prerequisite (upstream) topic IDs for a given node.
 */
export function getUpstreamAncestors(
  topicId: string,
  edges: readonly DependencyEdge[],
): Set<string> {
  const visited = new Set<string>();
  const queue = getPrerequisiteIds(topicId, edges);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const next of getPrerequisiteIds(current, edges)) {
      if (!visited.has(next)) {
        queue.push(next);
      }
    }
  }

  return visited;
}

/**
 * Collects all transitive dependent (downstream) topic IDs for a given node.
 */
export function getDownstreamDescendants(
  topicId: string,
  edges: readonly DependencyEdge[],
): Set<string> {
  const visited = new Set<string>();
  const queue = getDependentIds(topicId, edges);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const next of getDependentIds(current, edges)) {
      if (!visited.has(next)) {
        queue.push(next);
      }
    }
  }

  return visited;
}

/**
 * Prevents archiving a topic while other active topics depend on it as a prerequisite.
 */
export function validateArchiveTopic(
  topicId: string,
  activeTopicIds: readonly string[],
  edges: readonly TopicDependencyRecord[] | readonly DependencyEdge[],
): ArchiveValidationResult {
  const activeSet = new Set(activeTopicIds);
  const blockingDependentIds = edges
    .filter(
      (edge) =>
        edge.prerequisite_topic_id === topicId &&
        edge.topic_id !== topicId &&
        activeSet.has(edge.topic_id),
    )
    .map((edge) => edge.topic_id);

  if (blockingDependentIds.length > 0) {
    return {
      allowed: false,
      blockingDependentIds,
      message:
        "Não é possível arquivar este tópico enquanto outros tópicos ativos dependerem dele. Remova ou redirecione essas dependências primeiro.",
    };
  }

  return { allowed: true, blockingDependentIds: [] };
}

/**
 * Prevents archiving a module when active topics outside the module depend on
 * active topics inside the module.
 */
export function validateArchiveModule(
  moduleId: string,
  activeTopics: readonly Pick<TopicRecord, "id" | "module_id">[],
  edges: readonly TopicDependencyRecord[] | readonly DependencyEdge[],
): ArchiveValidationResult {
  const moduleTopicIds = new Set(
    activeTopics.filter((t) => t.module_id === moduleId).map((t) => t.id),
  );
  const externalActiveTopicIds = new Set(
    activeTopics.filter((t) => t.module_id !== moduleId).map((t) => t.id),
  );

  const blockingDependentIds = Array.from(
    new Set(
      edges
        .filter(
          (edge) =>
            moduleTopicIds.has(edge.prerequisite_topic_id) &&
            externalActiveTopicIds.has(edge.topic_id),
        )
        .map((edge) => edge.topic_id),
    ),
  );

  if (blockingDependentIds.length > 0) {
    return {
      allowed: false,
      blockingDependentIds,
      message:
        "Não é possível arquivar este módulo enquanto tópicos ativos de outros módulos dependerem dos seus tópicos.",
    };
  }

  return { allowed: true, blockingDependentIds: [] };
}

export interface StageMacroEdge {
  fromModuleId: string;
  toModuleId: string;
}

export interface StageDependencyGraph {
  rawEdges: StageMacroEdge[];
  macroEdges: StageMacroEdge[];
  macroPrereqsByModuleId: Map<string, string[]>;
  layerByModuleId: Map<string, number>;
  maxLayer: number;
}

/**
 * Derives a clean macro stage-level dependency graph from topic-level edges,
 * applying transitive reduction so the Level 1 Macro Map displays only minimal
 * direct progression arrows without cross-stage visual clutter.
 */
export function deriveStageDependencyGraph(
  modules: readonly { id: string; sort_order: number }[],
  topics: readonly { id: string; module_id: string }[],
  dependencies: readonly DependencyEdge[],
): StageDependencyGraph {
  const moduleOrder = new Map(modules.map((m, idx) => [m.id, idx]));
  const moduleByTopicId = new Map(topics.map((t) => [t.id, t.module_id]));

  const rawEdgeKeys = new Set<string>();
  const rawEdges: StageMacroEdge[] = [];
  const adj = new Map<string, Set<string>>();

  for (const mod of modules) {
    adj.set(mod.id, new Set());
  }

  for (const dep of dependencies) {
    const fromMod = moduleByTopicId.get(dep.prerequisite_topic_id);
    const toMod = moduleByTopicId.get(dep.topic_id);
    if (!fromMod || !toMod || fromMod === toMod) continue;
    if (!moduleOrder.has(fromMod) || !moduleOrder.has(toMod)) continue;

    const key = `${fromMod}->${toMod}`;
    if (!rawEdgeKeys.has(key)) {
      rawEdgeKeys.add(key);
      rawEdges.push({ fromModuleId: fromMod, toModuleId: toMod });
      adj.get(fromMod)!.add(toMod);
    }
  }

  // Transitive reduction: keep (u -> v) iff v is not reachable from u via any other path of length >= 2
  const canReachWithoutDirect = (start: string, target: string): boolean => {
    const visited = new Set<string>();
    const queue: string[] = [];

    for (const neighbor of adj.get(start) ?? []) {
      if (neighbor === target) continue;
      visited.add(neighbor);
      queue.push(neighbor);
    }

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current === target) return true;
      for (const next of adj.get(current) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }

    return false;
  };

  const macroEdges = rawEdges
    .filter((edge) => !canReachWithoutDirect(edge.fromModuleId, edge.toModuleId))
    .sort((a, b) => {
      const fromCmp =
        (moduleOrder.get(a.fromModuleId) ?? 0) - (moduleOrder.get(b.fromModuleId) ?? 0);
      if (fromCmp !== 0) return fromCmp;
      return (
        (moduleOrder.get(a.toModuleId) ?? 0) - (moduleOrder.get(b.toModuleId) ?? 0)
      );
    });

  const macroPrereqsByModuleId = new Map<string, string[]>();
  for (const mod of modules) {
    macroPrereqsByModuleId.set(mod.id, []);
  }
  for (const edge of macroEdges) {
    macroPrereqsByModuleId.get(edge.toModuleId)!.push(edge.fromModuleId);
  }

  // Compute topological longest-path layer for clean left-to-right macro layout
  const layerByModuleId = new Map<string, number>();
  const visiting = new Set<string>();

  const computeLayer = (moduleId: string): number => {
    const cached = layerByModuleId.get(moduleId);
    if (cached !== undefined) return cached;
    if (visiting.has(moduleId)) return 0;

    visiting.add(moduleId);
    const prereqs = macroPrereqsByModuleId.get(moduleId) ?? [];
    let layer = 0;
    for (const p of prereqs) {
      layer = Math.max(layer, computeLayer(p) + 1);
    }
    visiting.delete(moduleId);
    layerByModuleId.set(moduleId, layer);
    return layer;
  };

  let maxLayer = 0;
  for (const mod of modules) {
    const layer = computeLayer(mod.id);
    if (layer > maxLayer) maxLayer = layer;
  }

  return {
    rawEdges,
    macroEdges,
    macroPrereqsByModuleId,
    layerByModuleId,
    maxLayer,
  };
}
