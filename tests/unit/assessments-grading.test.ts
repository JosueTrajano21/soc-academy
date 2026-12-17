import { describe, expect, it } from "vitest";
import {
  areMandatoryActivitiesApproved,
  areMandatoryAssessmentsPassed,
  buildSubmittedAttemptQuestionReviews,
  calculatePassRatePercent,
  gradeAssessmentSubmission,
  stripAnswerKeyForActiveAttempt,
} from "@/features/assessments/domain/grading";
import type {
  ServerQuestionOptionRecord,
  ServerQuestionRecord,
} from "@/features/assessments/domain/types";

const USER_ID = "00000000-0000-4000-8000-000000000001";
const ASSESSMENT_ID = "00000000-0000-4000-8000-000000000050";

function createSampleQuestionBank() {
  const questions: ServerQuestionRecord[] = [
    {
      id: "q1",
      user_id: USER_ID,
      assessment_id: ASSESSMENT_ID,
      question_type: "multiple_choice",
      prompt: "Qual anel de execução compartilha espaço de memória do núcleo?",
      explanation: "Kernel Mode (Ring 0) compartilha memória e controla o hardware.",
      difficulty: "beginner",
      points: 2,
      sort_order: 1,
      archived_at: null,
    },
    {
      id: "q2",
      user_id: USER_ID,
      assessment_id: ASSESSMENT_ID,
      question_type: "true_false",
      prompt: "Verdadeiro ou Falso: Degaussing elimina dados em SSDs NVMe.",
      explanation: "Falso. SSDs usam Flash NAND não magnética com wear leveling.",
      difficulty: "intermediate",
      points: 1,
      sort_order: 2,
      archived_at: null,
    },
  ];

  const optionsByQuestionId = new Map<string, ServerQuestionOptionRecord[]>([
    [
      "q1",
      [
        {
          id: "q1-a",
          user_id: USER_ID,
          question_id: "q1",
          label: "A",
          option_text: "User Mode",
          is_correct: false,
          sort_order: 1,
        },
        {
          id: "q1-b",
          user_id: USER_ID,
          question_id: "q1",
          label: "B",
          option_text: "Kernel Mode (Ring 0)",
          is_correct: true,
          sort_order: 2,
        },
      ],
    ],
    [
      "q2",
      [
        {
          id: "q2-v",
          user_id: USER_ID,
          question_id: "q2",
          label: "V",
          option_text: "Verdadeiro",
          is_correct: false,
          sort_order: 1,
        },
        {
          id: "q2-f",
          user_id: USER_ID,
          question_id: "q2",
          label: "F",
          option_text: "Falso",
          is_correct: true,
          sort_order: 2,
        },
      ],
    ],
  ]);

  return { questions, optionsByQuestionId };
}

describe("assessments grading domain (correção server-side e proteção de gabarito)", () => {
  it("remove estritamente is_correct e explanation antes do envio da avaliação", () => {
    const { questions, optionsByQuestionId } = createSampleQuestionBank();
    const publicQuestions = stripAnswerKeyForActiveAttempt(
      questions,
      optionsByQuestionId,
    );

    expect(publicQuestions).toHaveLength(2);
    for (const q of publicQuestions) {
      expect("explanation" in q).toBe(false);
      for (const opt of q.options) {
        expect("is_correct" in opt).toBe(false);
      }
    }
  });

  it("corrige múltipla escolha e verdadeiro/falso no servidor calculando aprovação (>= 70%) e reprovação (< 70%)", () => {
    const { questions, optionsByQuestionId } = createSampleQuestionBank();

    // Acerta ambas: 3/3 = 100% -> Aprovado
    const passRes = gradeAssessmentSubmission({
      questions,
      optionsByQuestionId,
      submittedAnswers: [
        { questionId: "q1", selectedOptionId: "q1-b" },
        { questionId: "q2", selectedOptionId: "q2-f" },
      ],
      passingScorePercent: 70,
    });
    expect(passRes.ok).toBe(true);
    if (passRes.ok) {
      expect(passRes.scorePercent).toBe(100);
      expect(passRes.earnedPoints).toBe(3);
      expect(passRes.maxPoints).toBe(3);
      expect(passRes.correctCount).toBe(2);
      expect(passRes.passed).toBe(true);
      expect(passRes.feedbackSummary).toContain("Aprovado");
    }

    // Acerta apenas q2 (1 pt de 3 = 33%) -> Reprovado
    const failRes = gradeAssessmentSubmission({
      questions,
      optionsByQuestionId,
      submittedAnswers: [
        { questionId: "q1", selectedOptionId: "q1-a" },
        { questionId: "q2", selectedOptionId: "q2-f" },
      ],
      passingScorePercent: 70,
    });
    expect(failRes.ok).toBe(true);
    if (failRes.ok) {
      expect(failRes.scorePercent).toBe(33);
      expect(failRes.earnedPoints).toBe(1);
      expect(failRes.passed).toBe(false);
      expect(failRes.feedbackSummary).toContain("Reprovado");
    }
  });

  it("rejeita respostas incompletas, duplicadas ou com alternativas/questões adulteradas", () => {
    const { questions, optionsByQuestionId } = createSampleQuestionBank();

    const missing = gradeAssessmentSubmission({
      questions,
      optionsByQuestionId,
      submittedAnswers: [{ questionId: "q1", selectedOptionId: "q1-b" }],
      passingScorePercent: 70,
    });
    expect(missing.ok).toBe(false);

    const dup = gradeAssessmentSubmission({
      questions,
      optionsByQuestionId,
      submittedAnswers: [
        { questionId: "q1", selectedOptionId: "q1-b" },
        { questionId: "q1", selectedOptionId: "q1-a" },
      ],
      passingScorePercent: 70,
    });
    expect(dup.ok).toBe(false);

    // Tentativa de enviar alternativa de q2 como resposta de q1
    const crossOption = gradeAssessmentSubmission({
      questions,
      optionsByQuestionId,
      submittedAnswers: [
        { questionId: "q1", selectedOptionId: "q2-f" },
        { questionId: "q2", selectedOptionId: "q2-f" },
      ],
      passingScorePercent: 70,
    });
    expect(crossOption.ok).toBe(false);
  });

  it("constrói revisão pós-envio com explicações e calcula taxa de aprovação e critérios obrigatórios", () => {
    const { questions, optionsByQuestionId } = createSampleQuestionBank();
    const review = buildSubmittedAttemptQuestionReviews({
      questions,
      optionsByQuestionId,
      answersByQuestionId: new Map([
        ["q1", { selected_option_id: "q1-b", is_correct: true, points_awarded: 2 }],
        ["q2", { selected_option_id: "q2-v", is_correct: false, points_awarded: 0 }],
      ]),
    });

    expect(review[0]?.isCorrect).toBe(true);
    expect(review[0]?.explanation).toContain("Kernel Mode");
    expect(review[1]?.isCorrect).toBe(false);
    expect(review[1]?.correctOptionId).toBe("q2-f");

    expect(calculatePassRatePercent([])).toBeNull();
    expect(
      calculatePassRatePercent([
        { status: "in_progress", passed: false },
        { status: "submitted", passed: false },
        { status: "submitted", passed: true },
      ]),
    ).toBe(50);

    expect(areMandatoryActivitiesApproved(["a1", "a2"], new Set(["a1"]))).toBe(false);
    expect(areMandatoryActivitiesApproved(["a1", "a2"], new Set(["a1", "a2"]))).toBe(
      true,
    );
    expect(areMandatoryAssessmentsPassed(["p1"], new Set(["p1"]))).toBe(true);
  });
});
