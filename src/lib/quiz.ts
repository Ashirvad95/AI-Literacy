export const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"] as const;
export const QUESTION_COUNTS = [5, 10, 15] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

export type QuizQuestion = {
  scenario: string;
  question: string;
  choices: [string, string, string, string];
  correctIndex: number;
  explanation: string;
};

export function isDifficulty(value: unknown): value is Difficulty {
  return (
    typeof value === "string" &&
    DIFFICULTIES.some((difficulty) => difficulty === value)
  );
}

export function isQuestionCount(value: unknown): value is (typeof QUESTION_COUNTS)[number] {
  return (
    typeof value === "number" &&
    QUESTION_COUNTS.some((count) => count === value)
  );
}

export function isQuizQuestion(value: unknown): value is QuizQuestion {
  if (typeof value !== "object" || value === null) return false;

  const question = value as Record<string, unknown>;
  return (
    typeof question.scenario === "string" &&
    question.scenario.trim().length > 0 &&
    typeof question.question === "string" &&
    question.question.trim().length > 0 &&
    Array.isArray(question.choices) &&
    question.choices.length === 4 &&
    question.choices.every(
      (choice) => typeof choice === "string" && choice.trim().length > 0,
    ) &&
    typeof question.correctIndex === "number" &&
    Number.isInteger(question.correctIndex) &&
    question.correctIndex >= 0 &&
    question.correctIndex < 4 &&
    typeof question.explanation === "string" &&
    question.explanation.trim().length > 0
  );
}
