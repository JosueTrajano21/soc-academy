import { describe, expect, it } from "vitest";
import {
  deriveStageDependencyGraph,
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

  it("deriva grafo macro de etapas com redução transitiva e camadas paralelas limpas", () => {
    const stages = [
      { id: "e1", sort_order: 1 },
      { id: "e2", sort_order: 2 },
      { id: "e3", sort_order: 3 },
      { id: "e4", sort_order: 4 },
      { id: "e5", sort_order: 5 },
    ];
    const stageTopics = [
      { id: "f1", module_id: "e1" },
      { id: "so2", module_id: "e2" },
      { id: "rd3", module_id: "e3" },
      { id: "sg4", module_id: "e4" },
      { id: "oc5", module_id: "e5" },
    ];
    const stageEdges = [
      { topic_id: "so2", prerequisite_topic_id: "f1" },
      { topic_id: "rd3", prerequisite_topic_id: "f1" },
      { topic_id: "sg4", prerequisite_topic_id: "so2" },
      { topic_id: "sg4", prerequisite_topic_id: "rd3" },
      // Atalho transitivo e1 -> e4 (deve ser removido na redução transitiva do mapa macro)
      { topic_id: "sg4", prerequisite_topic_id: "f1" },
      { topic_id: "oc5", prerequisite_topic_id: "sg4" },
      // Atalho transitivo e2 -> e5 (também removido na visão macro)
      { topic_id: "oc5", prerequisite_topic_id: "so2" },
    ];

    const macro = deriveStageDependencyGraph(stages, stageTopics, stageEdges);

    expect(macro.rawEdges.length).toBe(7);
    expect(macro.macroEdges).toEqual([
      { fromModuleId: "e1", toModuleId: "e2" },
      { fromModuleId: "e1", toModuleId: "e3" },
      { fromModuleId: "e2", toModuleId: "e4" },
      { fromModuleId: "e3", toModuleId: "e4" },
      { fromModuleId: "e4", toModuleId: "e5" },
    ]);
    expect(macro.layerByModuleId.get("e1")).toBe(0);
    expect(macro.layerByModuleId.get("e2")).toBe(1);
    expect(macro.layerByModuleId.get("e3")).toBe(1);
    expect(macro.layerByModuleId.get("e4")).toBe(2);
    expect(macro.layerByModuleId.get("e5")).toBe(3);
    expect(macro.maxLayer).toBe(3);
  });
});
