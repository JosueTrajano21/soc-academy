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
