import { describe, expect, it } from "vitest";
import {
  detectCycle,
  getDownstreamDescendants,
  getUpstreamAncestors,
  topologicalSortTopics,
  validateArchiveModule,
  validateArchiveTopic,
  validateEdgeAddition,
} from "@/features/roadmaps/domain/dag";

describe("Motor DAG de dependências (domínio puro)", () => {
  const topics = [
    { id: "t-1-1", module_id: "m1", sort_order: 1, code: "1.1" },
    { id: "t-1-2", module_id: "m1", sort_order: 2, code: "1.2" },
    { id: "t-2-1", module_id: "m2", sort_order: 1, code: "2.1" },
    { id: "t-3-1", module_id: "m3", sort_order: 1, code: "3.1" },
    { id: "t-4-1", module_id: "m4", sort_order: 1, code: "4.1" },
  ];
  const ids = topics.map((t) => t.id);
  const moduleOrder = new Map([
    ["m1", 1],
    ["m2", 2],
    ["m3", 3],
    ["m4", 4],
  ]);

  const validEdges = [
    { topic_id: "t-1-2", prerequisite_topic_id: "t-1-1" },
    { topic_id: "t-3-1", prerequisite_topic_id: "t-1-2" },
    { topic_id: "t-3-1", prerequisite_topic_id: "t-2-1" },
    { topic_id: "t-4-1", prerequisite_topic_id: "t-3-1" },
  ];

  it("rejeita auto dependência (self-loop)", () => {
    const result = validateEdgeAddition(ids, validEdges, {
      topic_id: "t-1-1",
      prerequisite_topic_id: "t-1-1",
    });

    expect(result.valid).toBe(false);
    expect(result.reason).toBe("self_loop");
  });

  it("rejeita dependência duplicada e nós desconhecidos/arquivados", () => {
    const dup = validateEdgeAddition(ids, validEdges, {
      topic_id: "t-1-2",
      prerequisite_topic_id: "t-1-1",
    });
    expect(dup.valid).toBe(false);
    expect(dup.reason).toBe("duplicate");

    const unknown = validateEdgeAddition(ids, validEdges, {
      topic_id: "t-archived",
      prerequisite_topic_id: "t-1-1",
    });
    expect(unknown.valid).toBe(false);
    expect(unknown.reason).toBe("unknown_node");
  });

  it("rejeita ciclo direto (A -> B -> A) e ciclo transitivo multi-saltos", () => {
    const directCycle = validateEdgeAddition(ids, validEdges, {
      topic_id: "t-1-1",
      prerequisite_topic_id: "t-1-2",
    });
    expect(directCycle.valid).toBe(false);
    expect(directCycle.reason).toBe("cycle");

    const multiHopCycle = validateEdgeAddition(ids, validEdges, {
      topic_id: "t-1-1",
      prerequisite_topic_id: "t-4-1",
    });
    expect(multiHopCycle.valid).toBe(false);
    expect(multiHopCycle.reason).toBe("cycle");
    expect(multiHopCycle.cyclePath?.length).toBeGreaterThanOrEqual(3);
  });

  it("aceita aresta válida entre módulos sem criar ciclo", () => {
    const ok = validateEdgeAddition(ids, validEdges, {
      topic_id: "t-4-1",
      prerequisite_topic_id: "t-2-1",
    });
    expect(ok.valid).toBe(true);
    expect(
      detectCycle(ids, [
        ...validEdges,
        { topic_id: "t-4-1", prerequisite_topic_id: "t-2-1" },
      ]).hasCycle,
    ).toBe(false);
  });

  it("calcula ordenação topológica determinística respeitando dependências múltiplas", () => {
    const topo = topologicalSortTopics(topics, validEdges, moduleOrder);
    expect(topo.hasCycle).toBe(false);
    expect(topo.remainingIds).toEqual([]);
    expect(topo.orderedIds).toEqual(["t-1-1", "t-1-2", "t-2-1", "t-3-1", "t-4-1"]);

    // Pré-requisitos sempre precedem seus dependentes
    for (const edge of validEdges) {
      expect(topo.orderedIds.indexOf(edge.prerequisite_topic_id)).toBeLessThan(
        topo.orderedIds.indexOf(edge.topic_id),
      );
    }
  });

  it("identifica cadeia completa de ancestrais (upstream) e descendentes (downstream)", () => {
    const upstream = getUpstreamAncestors("t-3-1", validEdges);
    expect(Array.from(upstream).sort()).toEqual(["t-1-1", "t-1-2", "t-2-1"]);

    const downstream = getDownstreamDescendants("t-1-1", validEdges);
    expect(Array.from(downstream).sort()).toEqual(["t-1-2", "t-3-1", "t-4-1"]);
  });

  it("bloqueia arquivamento de tópico ou módulo quando há dependentes ativos", () => {
    const blockedTopic = validateArchiveTopic("t-1-2", ids, validEdges);
    expect(blockedTopic.allowed).toBe(false);
    expect(blockedTopic.blockingDependentIds).toEqual(["t-3-1"]);

    const allowedLeafTopic = validateArchiveTopic("t-4-1", ids, validEdges);
    expect(allowedLeafTopic.allowed).toBe(true);

    const blockedModule = validateArchiveModule("m1", topics, validEdges);
    expect(blockedModule.allowed).toBe(false);
    expect(blockedModule.blockingDependentIds).toEqual(["t-3-1"]);

    const allowedLeafModule = validateArchiveModule("m4", topics, validEdges);
    expect(allowedLeafModule.allowed).toBe(true);
  });
});
