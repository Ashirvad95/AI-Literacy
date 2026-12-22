import type { QuizQuestion } from "@/lib/quiz";

const STORAGE_KEY = "brightside.quiz-history.v1";
const PROMPT_HISTORY_LIMIT = 25;

export type SavedQuizQuestion = {
  topic: string;
  scenario: string;
  question: string;
};

function normalize(value: string) {
  return value
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function isSavedQuestion(value: unknown): value is SavedQuizQuestion {
  if (typeof value !== "object" || value === null) return false;
  const question = value as Record<string, unknown>;
  return (
    typeof question.topic === "string" &&
    typeof question.scenario === "string" &&
    typeof question.question === "string"
  );
}

export function readQuizHistory(): SavedQuizQuestion[] {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === null) return [];

    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed) || !parsed.every(isSavedQuestion)) {
      throw new Error("Saved quiz history has an invalid format.");
    }

    return parsed;
  } catch (error) {
    console.error("Could not read browser quiz history", error);
    throw new Error(
      "Couldn't read your saved quiz history. Please clear this site's local storage and try again.",
    );
  }
}

export function getPromptHistory(history: SavedQuizQuestion[]) {
  return history
    .slice(-PROMPT_HISTORY_LIMIT)
    .map(({ scenario, question }) => ({ scenario, question }));
}

export function hasRepeatedQuestions(
  questions: QuizQuestion[],
  history: SavedQuizQuestion[],
) {
  const seenQuestions = new Set(history.map((entry) => normalize(entry.question)));
  const seenScenarios = new Set(history.map((entry) => normalize(entry.scenario)));

  for (const question of questions) {
    const questionKey = normalize(question.question);
    const scenarioKey = normalize(question.scenario);
    if (
      seenQuestions.has(questionKey) ||
      seenScenarios.has(scenarioKey) ||
      questionKey.length === 0 ||
      scenarioKey.length === 0
    ) {
      return true;
    }

    seenQuestions.add(questionKey);
    seenScenarios.add(scenarioKey);
  }

  return false;
}

export function saveQuizHistory(
  history: SavedQuizQuestion[],
  topic: string,
  questions: QuizQuestion[],
) {
  const topicKey = normalize(topic);
  const updated = [
    ...history,
    ...questions.map(({ scenario, question }) => ({
      topic: topicKey,
      scenario,
      question,
    })),
  ];

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error("Could not save browser quiz history", error);
    throw new Error(
      "Couldn't save your quiz history, so repeat prevention is unavailable. Check your browser storage and try again.",
    );
  }
}
