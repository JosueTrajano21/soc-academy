import { describe, expect, it } from "vitest";
import { buildDashboardRoadmapSnapshot } from "@/features/dashboard/mappers";
import {
  buildRoadmapViewModel,
  calculateProgressPercent,
  createDefaultTopicProgress,
  evaluateTopicStatus,
  parseManualUnlockAudit,
} from "@/features/roadmaps/domain/progress";
import type {
  ModuleRecord,
  RoadmapRecord,
  TopicDependencyRecord,
  TopicProgressRecord,
  TopicRecord,
} from "@/features/roadmaps/domain/types";

const USER_ID = "00000000-0000-4000-8000-000000000001";
const ROADMAP_ID = "00000000-0000-4000-8000-000000000010";
const NOW = "2026-12-15T05:00:00.000Z";

function makeRoadmap(): RoadmapRecord {
  return {
    id: ROADMAP_ID,
    user_id: USER_ID,
    slug: "formacao-soc-n1-blue-team-junior",
    title: "Formação Analista de SOC N1 e Blue Team Júnior",
    description: "Trilha oficial de SOC N1.",
    status: "active",
    is_primary: true,
    sort_order: 1,
    archived_at: null,
    created_at: NOW,
    updated_at: NOW,
  };
}

function makeModule(
  id: string,
  code: string,
  sortOrder: number,
  archivedAt: string | null = null,
): ModuleRecord {
  return {
    id,
    user_id: USER_ID,
    roadmap_id: ROADMAP_ID,
    code,
    title: `Módulo ${code}`,
    description: "",
    practical_focus: "",
    sort_order: sortOrder,
    archived_at: archivedAt,
    created_at: NOW,
    updated_at: NOW,
  };
}

function makeTopic(
  id: string,
  moduleId: string,
  code: string,
  sortOrder: number,
  overrides: Partial<TopicRecord> = {},
): TopicRecord {
  return {
    id,
    user_id: USER_ID,
    roadmap_id: ROADMAP_ID,
    module_id: moduleId,
    code,
    slug: `topic-${code.replace(".", "-")}`,
    title: `Tópico ${code}`,
    description: "Descrição técnica",
    objective: "Objetivo técnico",
    difficulty: "beginner",
    estimated_minutes: 90,
    require_theory: true,
    require_activity: false,
    require_assessment: false,
    sort_order: sortOrder,
    archived_at: null,
    created_at: NOW,
    updated_at: NOW,
    ...overrides,
  };
}

function makeDep(id: string, topicId: string, prereqId: string): TopicDependencyRecord {
  return {
    id,
    user_id: USER_ID,
    roadmap_id: ROADMAP_ID,
    topic_id: topicId,
    prerequisite_topic_id: prereqId,
    created_at: NOW,
  };
}

function makeProgress(
  topicId: string,
  overrides: Partial<TopicProgressRecord> = {},
): TopicProgressRecord {
  return {
    ...createDefaultTopicProgress(USER_ID, topicId),
    id: `prog-${topicId}`,
    ...overrides,
  };
}

describe("Cálculo de progresso e máquina de estados dos tópicos", () => {
  it("aplica a fórmula oficial (concluídos / ativos) × 100 de forma consistente", () => {
    expect(calculateProgressPercent(0, 0)).toBe(0);
    expect(calculateProgressPercent(0, 39)).toBe(0);
    expect(calculateProgressPercent(1, 39)).toBe(3);
    expect(calculateProgressPercent(13, 39)).toBe(33);
    expect(calculateProgressPercent(39, 39)).toBe(100);
    expect(calculateProgressPercent(45, 39)).toBe(100);
  });

  it("respeita critérios de avaliação obrigatória (awaiting_assessment) e atividade prática", () => {
    const withAssessment = makeTopic("t1", "m1", "1.1", 1, {
      require_theory: true,
      require_assessment: true,
    });
    const theoryDone = makeProgress("t1", {
      started_at: NOW,
      theory_completed: true,
      assessment_passed: false,
    });

    expect(evaluateTopicStatus(withAssessment, theoryDone, [])).toBe(
      "awaiting_assessment",
    );

    const passedAssessment = { ...theoryDone, assessment_passed: true };
    expect(evaluateTopicStatus(withAssessment, passedAssessment, [])).toBe("completed");

    const withActivity = makeTopic("t2", "m1", "1.2", 2, {
      require_theory: true,
      require_activity: true,
    });
    expect(evaluateTopicStatus(withActivity, theoryDone, [])).toBe("in_progress");
  });

  it("desbloqueia automaticamente tópicos dependentes somente quando todos os pré-requisitos são concluídos", () => {
    const modules = [makeModule("m1", "M01", 1), makeModule("m2", "M02", 2)];
    const topics = [
      makeTopic("t1", "m1", "1.1", 1),
      makeTopic("t2", "m1", "1.2", 2),
      makeTopic("t3", "m2", "2.1", 1),
    ];
    // t3 depende de t1 E t2 (dependências múltiplas)
    const deps = [makeDep("d1", "t3", "t1"), makeDep("d2", "t3", "t2")];

    // Cenário 1: somente t1 concluído -> t3 continua locked
    const vmPartial = buildRoadmapViewModel({
      roadmap: makeRoadmap(),
      modules,
      topics,
      dependencies: deps,
      progressRecords: [
        makeProgress("t1", {
          theory_completed: true,
          started_at: NOW,
          completed_at: NOW,
        }),
      ],
    });
    expect(vmPartial.topicsById["t1"]?.status).toBe("completed");
    expect(vmPartial.topicsById["t2"]?.status).toBe("available");
    expect(vmPartial.topicsById["t3"]?.status).toBe("locked");
    expect(vmPartial.topicsById["t3"]?.pendingPrerequisites.map((p) => p.code)).toEqual(
      ["1.2"],
    );

    // Cenário 2: t1 e t2 concluídos -> t3 desbloqueado automaticamente para available
    const vmUnlocked = buildRoadmapViewModel({
      roadmap: makeRoadmap(),
      modules,
      topics,
      dependencies: deps,
      progressRecords: [
        makeProgress("t1", {
          theory_completed: true,
          started_at: NOW,
          completed_at: NOW,
        }),
        makeProgress("t2", {
          theory_completed: true,
          started_at: NOW,
          completed_at: NOW,
        }),
      ],
    });
    expect(vmUnlocked.topicsById["t3"]?.status).toBe("available");
    expect(vmUnlocked.summary.completedTopics).toBe(2);
    expect(vmUnlocked.summary.totalTopics).toBe(3);
    expect(vmUnlocked.summary.progressPercent).toBe(67);

    // Mesma porcentagem no Dashboard snapshot (zero inconsistência entre telas)
    const dash = buildDashboardRoadmapSnapshot(vmUnlocked);
    expect(dash.kpiData.roadmapProgressPercent).toBe(67);
    expect(dash.overallProgressPercent).toBe(67);
  });

  it("permite liberação manual auditada e preserva trilha de auditoria", () => {
    const modules = [makeModule("m1", "M01", 1)];
    const topics = [makeTopic("t1", "m1", "1.1", 1), makeTopic("t2", "m1", "1.2", 2)];
    const deps = [makeDep("d1", "t2", "t1")];

    const audit = parseManualUnlockAudit([
      {
        unlockedBy: USER_ID,
        unlockedAt: NOW,
        reason: "Conhecimento prévio validado em produção.",
      },
      { invalid: true },
    ]);
    expect(audit).toHaveLength(1);

    const vm = buildRoadmapViewModel({
      roadmap: makeRoadmap(),
      modules,
      topics,
      dependencies: deps,
      progressRecords: [
        makeProgress("t2", {
          manual_unlock: true,
          manual_unlock_reason: audit[0]!.reason,
          manual_unlocked_by: USER_ID,
          manual_unlocked_at: NOW,
          manual_unlock_audit: audit,
        }),
      ],
    });

    expect(vm.topicsById["t1"]?.status).toBe("available");
    expect(vm.topicsById["t2"]?.status).toBe("available");
    expect(vm.topicsById["t2"]?.progress.manual_unlock_audit).toHaveLength(1);
  });

  it("exclui tópicos e módulos arquivados do cálculo de progresso preservando histórico", () => {
    const modules = [makeModule("m1", "M01", 1), makeModule("m-arch", "M02", 2, NOW)];
    const topics = [
      makeTopic("t1", "m1", "1.1", 1),
      makeTopic("t2", "m1", "1.2", 2),
      makeTopic("t-arch", "m1", "1.3", 3, { archived_at: NOW }),
      makeTopic("t-in-arch-mod", "m-arch", "2.1", 1),
    ];

    const vm = buildRoadmapViewModel({
      roadmap: makeRoadmap(),
      modules,
      topics,
      dependencies: [],
      progressRecords: [
        makeProgress("t1", {
          theory_completed: true,
          started_at: NOW,
          completed_at: NOW,
        }),
        makeProgress("t-arch", {
          theory_completed: true,
          started_at: NOW,
          completed_at: NOW,
        }),
      ],
    });

    expect(vm.summary.totalModules).toBe(1);
    expect(vm.summary.totalTopics).toBe(2);
    expect(vm.summary.completedTopics).toBe(1);
    expect(vm.summary.progressPercent).toBe(50);
    expect(vm.archivedModules).toHaveLength(1);
    expect(vm.archivedTopics).toHaveLength(2);
  });

  it("prioriza tópicos em andamento antes de disponíveis nas recomendações de próximo passo", () => {
    const modules = [makeModule("m1", "M01", 1)];
    const topics = [makeTopic("t1", "m1", "1.1", 1), makeTopic("t2", "m1", "1.2", 2)];

    const vm = buildRoadmapViewModel({
      roadmap: makeRoadmap(),
      modules,
      topics,
      dependencies: [],
      progressRecords: [makeProgress("t2", { started_at: NOW })],
    });

    expect(vm.summary.nextRecommendedTopics[0]?.topic.code).toBe("1.2");
    expect(vm.summary.nextRecommendedTopics[1]?.topic.code).toBe("1.1");
  });
});
