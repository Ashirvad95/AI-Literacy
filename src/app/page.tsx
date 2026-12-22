"use client";

import Link from "next/link";
import { useState } from "react";
import {
  DIFFICULTIES,
  QUESTION_COUNTS,
  type Difficulty,
  type QuizQuestion,
} from "@/lib/quiz";
import {
  getPromptHistory,
  hasRepeatedQuestions,
  readQuizHistory,
  saveQuizHistory,
} from "@/lib/quiz-history";

type Quiz = {
  topic: string;
  difficulty: Difficulty;
  questions: QuizQuestion[];
};

const suggestedTopics = [
  "AI fundamentals",
  "Prompt engineering",
  "Responsible AI",
  "Machine learning",
];

export default function Home() {
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("Beginner");
  const [questionCount, setQuestionCount] = useState(5);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generateQuiz(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const normalizedTopic = topic.trim();
      const history = readQuizHistory();
      const previousQuestions = getPromptHistory(history);

      async function requestQuiz(
        excludedQuestions: Pick<QuizQuestion, "scenario" | "question">[],
      ) {
        const response = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic: normalizedTopic,
            difficulty,
            count: questionCount,
            previousQuestions: excludedQuestions,
          }),
        });
        const result: unknown = await response.json();

        if (!response.ok) {
          const message =
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "We couldn't create your quiz. Please try again.";
          throw new Error(message);
        }

        return result as Quiz;
      }

      let generatedQuiz = await requestQuiz(previousQuestions);
      if (hasRepeatedQuestions(generatedQuiz.questions, history)) {
        const retryExclusions = [
          ...previousQuestions,
          ...generatedQuiz.questions.map(({ scenario, question }) => ({
            scenario,
            question,
          })),
        ].slice(-40);
        generatedQuiz = await requestQuiz(retryExclusions);

        if (hasRepeatedQuestions(generatedQuiz.questions, history)) {
          throw new Error(
            "We couldn't create a quiz without repeating a previous question. Please try again or choose a different topic.",
          );
        }
      }

      saveQuizHistory(history, normalizedTopic, generatedQuiz.questions);
      setQuiz(generatedQuiz);
      setAnswers(Array(generatedQuiz.questions.length).fill(null));
      setCurrentQuestion(0);
      setFinished(false);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "We couldn't create your quiz. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function startOver() {
    setQuiz(null);
    setAnswers([]);
    setCurrentQuestion(0);
    setFinished(false);
    setError("");
  }

  const score =
    quiz?.questions.reduce(
      (total, question, index) =>
        total + (answers[index] === question.correctIndex ? 1 : 0),
      0,
    ) ?? 0;

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link
          aria-label="Brightside home"
          className="brand"
          href="/"
          onClick={(event) => {
            event.preventDefault();
            startOver();
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            b
          </span>
          <span>bright<span className="brand-accent">side</span></span>
        </Link>
        <nav className="topbar-nav" aria-label="Main navigation">
          <span className="nav-active">Learn</span>
          <span>AI literacy</span>
        </nav>
        <span className="guest-badge">
          <span className="status-dot" />
          Open learning
        </span>
      </header>

      {quiz ? (
        <section className="quiz-area" aria-live="polite">
          {!finished ? (
            <div className="quiz-card">
              <button className="back-link" onClick={startOver} type="button">
                <span aria-hidden="true">←</span> Back to quiz setup
              </button>
              <div className="quiz-heading">
                <div>
                  <p className="eyebrow">{quiz.difficulty} practice</p>
                  <h1>{quiz.topic}</h1>
                </div>
                <span className="question-count">
                  {currentQuestion + 1} <span>/ {quiz.questions.length}</span>
                </span>
              </div>
              <div
                className="progress-track"
                role="progressbar"
                aria-label="Quiz progress"
                aria-valuemin={0}
                aria-valuemax={quiz.questions.length}
                aria-valuenow={currentQuestion + 1}
              >
                <span
                  style={{
                    width: `${((currentQuestion + 1) / quiz.questions.length) * 100}%`,
                  }}
                />
              </div>

              <article className="question-block">
                <p className="question-label">
                  QUESTION {String(currentQuestion + 1).padStart(2, "0")}
                </p>
                <div className="scenario-box">
                  <span className="scenario-label">THE SCENARIO</span>
                  <p>{quiz.questions[currentQuestion].scenario}</p>
                </div>
                <h2>{quiz.questions[currentQuestion].question}</h2>
                <div className="answer-list">
                  {quiz.questions[currentQuestion].choices.map(
                    (choice, index) => {
                      const isSelected = answers[currentQuestion] === index;
                      const hasAnswered = answers[currentQuestion] !== null;
                      const isCorrectAnswer =
                        index === quiz.questions[currentQuestion].correctIndex;
                      const answerClass =
                        hasAnswered && isCorrectAnswer
                          ? " correct"
                          : hasAnswered && isSelected
                            ? " incorrect"
                            : isSelected
                              ? " selected"
                              : "";
                      return (
                        <button
                          aria-pressed={isSelected}
                          className={`answer-option${answerClass}`}
                          disabled={hasAnswered}
                          key={choice}
                          onClick={() =>
                            setAnswers((previous) =>
                              previous.map((answer, answerIndex) =>
                                answerIndex === currentQuestion
                                  ? index
                                  : answer,
                              ),
                            )
                          }
                          type="button"
                        >
                          <span className="option-letter">
                            {String.fromCharCode(65 + index)}
                          </span>
                          <span>{choice}</span>
                          <span className="option-check" aria-hidden="true">
                            {isSelected ? "✓" : ""}
                          </span>
                        </button>
                      );
                    },
                  )}
                </div>
                {answers[currentQuestion] !== null && (
                  <div
                    aria-atomic="true"
                    aria-live="polite"
                    className={`answer-feedback${
                      answers[currentQuestion] ===
                      quiz.questions[currentQuestion].correctIndex
                        ? " correct"
                        : " incorrect"
                    }`}
                    role="status"
                  >
                    <strong>
                      {answers[currentQuestion] ===
                      quiz.questions[currentQuestion].correctIndex
                        ? "That’s correct!"
                        : `Not quite. The correct answer is: ${quiz.questions[currentQuestion].choices[quiz.questions[currentQuestion].correctIndex]}`}
                    </strong>
                    <p>{quiz.questions[currentQuestion].explanation}</p>
                  </div>
                )}
              </article>

              <div className="quiz-controls">
                <button
                  className="button button-quiet"
                  disabled={currentQuestion === 0}
                  onClick={() => setCurrentQuestion((current) => current - 1)}
                  type="button"
                >
                  Previous
                </button>
                {currentQuestion < quiz.questions.length - 1 ? (
                  <button
                    className="button button-primary"
                    disabled={answers[currentQuestion] === null}
                    onClick={() => setCurrentQuestion((current) => current + 1)}
                    type="button"
                  >
                    Next question <span aria-hidden="true">→</span>
                  </button>
                ) : (
                  <button
                    className="button button-primary"
                    disabled={answers.some((answer) => answer === null)}
                    onClick={() => setFinished(true)}
                    type="button"
                  >
                    Finish quiz <span aria-hidden="true">→</span>
                  </button>
                )}
              </div>
              {answers.some((answer) => answer === null) && (
                <p className="answer-hint">Choose an answer to continue.</p>
              )}
            </div>
          ) : (
            <div className="results">
              <button className="back-link" onClick={startOver} type="button">
                <span aria-hidden="true">←</span> Create another quiz
              </button>
              <section className="result-banner">
                <span className="result-spark" aria-hidden="true">✦</span>
                <p className="eyebrow">QUIZ COMPLETE</p>
                <h1>
                  {score === quiz.questions.length
                    ? "Brilliant work!"
                    : score >= quiz.questions.length / 2
                      ? "You’re building momentum."
                      : "Every answer is a chance to learn."}
                </h1>
                <p className="result-copy">
                  You got <strong>{score} out of {quiz.questions.length}</strong>{" "}
                  correct on {quiz.topic}.
                </p>
                <div className="score-track" aria-label={`Score: ${score} of ${quiz.questions.length}`}>
                  <span style={{ width: `${(score / quiz.questions.length) * 100}%` }} />
                </div>
              </section>
              <div className="review-heading">
                <div>
                  <p className="eyebrow">TAKE A CLOSER LOOK</p>
                  <h2>Your answer review</h2>
                </div>
                <span>{quiz.questions.length} questions</span>
              </div>
              <div className="review-list">
                {quiz.questions.map((question, index) => {
                  const isCorrect = answers[index] === question.correctIndex;
                  const selectedAnswer = answers[index];
                  return (
                    <article className="review-card" key={`${index}-${question.question}`}>
                      <div className="review-card-top">
                        <span className={`review-status${isCorrect ? " correct" : ""}`}>
                          <span aria-hidden="true">{isCorrect ? "✓" : "↗"}</span>
                          {isCorrect ? "Correct" : "Keep learning"}
                        </span>
                        <span className="review-number">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <h3>{question.question}</h3>
                      <div className="review-scenario">
                        <span className="scenario-label">THE SCENARIO</span>
                        <p>{question.scenario}</p>
                      </div>
                      {!isCorrect && (
                        <p className="your-answer">
                          Your answer:{" "}
                          <span>
                            {selectedAnswer === null
                              ? "No answer"
                              : question.choices[selectedAnswer]}
                          </span>
                        </p>
                      )}
                      <p className="correct-answer">
                        <span aria-hidden="true">✓</span> {question.choices[question.correctIndex]}
                      </p>
                      <div className="explanation">
                        <span className="explanation-icon" aria-hidden="true">i</span>
                        <p>{question.explanation}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
              <button className="button button-primary another-quiz" onClick={startOver} type="button">
                Make another quiz <span aria-hidden="true">→</span>
              </button>
            </div>
          )}
        </section>
      ) : (
        <div className="home-layout">
          <section className="intro">
            <div className="intro-tag">
              <span className="tag-spark" aria-hidden="true">✳</span>
              YOUR FRIENDLY AI STUDY SPACE
            </div>
            <h1>
              A little AI know-how
              <br />
              goes a <span>long way.</span>
            </h1>
            <p className="intro-copy">
              Build confidence with AI, one curious question at a time.
              Pick a topic and we’ll make a quick quiz just for you.
            </p>
            <div className="learning-note">
              <span className="note-icon" aria-hidden="true">✦</span>
              <p><strong>Learn as you go.</strong> Every answer comes with a clear, helpful explanation.</p>
            </div>
            <div className="topic-decoration" aria-hidden="true">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="orbit-center">AI</div>
              <span className="orbit-dot dot-one">✦</span>
              <span className="orbit-dot dot-two">✳</span>
              <span className="orbit-dot dot-three">·</span>
            </div>
          </section>

          <section className="setup-card" aria-labelledby="setup-title">
            <div className="setup-card-header">
              <span className="card-icon" aria-hidden="true">✳</span>
              <span className="setup-label">YOUR NEXT LEARNING MOMENT</span>
            </div>
            <h2 id="setup-title">Let’s make it a good one.</h2>
            <p className="setup-copy">Choose what you’d like to explore.</p>

            <form onSubmit={generateQuiz}>
              <label className="field-label" htmlFor="topic">What are you curious about?</label>
              <div className="topic-input-wrap">
                <span className="input-search" aria-hidden="true">⌕</span>
                <input
                  autoComplete="off"
                  id="topic"
                  maxLength={120}
                  onChange={(event) => setTopic(event.target.value)}
                  placeholder="e.g. How does ChatGPT work?"
                  required
                  value={topic}
                />
              </div>
              <div className="suggestion-row" aria-label="Suggested topics">
                {suggestedTopics.map((suggestedTopic) => (
                  <button
                    className="topic-chip"
                    key={suggestedTopic}
                    onClick={() => setTopic(suggestedTopic)}
                    type="button"
                  >
                    {suggestedTopic}
                  </button>
                ))}
              </div>

              <fieldset className="difficulty-field">
                <legend className="field-label">Pick your pace</legend>
                <div className="difficulty-options">
                  {DIFFICULTIES.map((option) => (
                    <button
                      aria-pressed={difficulty === option}
                      className={`difficulty-option${difficulty === option ? " selected" : ""}`}
                      key={option}
                      onClick={() => setDifficulty(option)}
                      type="button"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="field-label question-select-label" htmlFor="question-count">
                How long have you got?
              </label>
              <div className="count-options" role="group" aria-label="Number of questions">
                {QUESTION_COUNTS.map((count) => (
                  <button
                    aria-pressed={questionCount === count}
                    className={`count-option${questionCount === count ? " selected" : ""}`}
                    key={count}
                    onClick={() => setQuestionCount(count)}
                    type="button"
                  >
                    <strong>{count}</strong>
                    <span>{count === 5 ? "Quick" : count === 10 ? "Focused" : "Deep dive"}</span>
                  </button>
                ))}
              </div>

              {error && <p className="error-message" role="alert">{error}</p>}
              {loading && (
                <div className="generation-status" role="status" aria-live="polite">
                  <span className="generation-orbit" aria-hidden="true">
                    <span>✦</span>
                  </span>
                  <div className="generation-copy">
                    <strong>Building your {questionCount}-question quiz</strong>
                    <p>Creating real-world scenarios and clear explanations.</p>
                  </div>
                  <span className="generation-track" aria-hidden="true">
                    <span />
                  </span>
                </div>
              )}
              <button className={`button button-primary generate-button${loading ? " is-loading" : ""}`} disabled={loading || !topic.trim()} type="submit">
                {loading ? (
                  <>
                    <span className="spinner" aria-hidden="true" />
                    Putting your quiz together…
                  </>
                ) : (
                  <>
                    Create my quiz <span aria-hidden="true">→</span>
                  </>
                )}
              </button>
              <p className="privacy-note">
                <span aria-hidden="true">♡</span> Free to explore. No account needed.
              </p>
            </form>
          </section>
        </div>
      )}

      <footer className="footer">
        <span>Small steps. Big ideas.</span>
        <span>Made for curious minds <span aria-hidden="true">✦</span></span>
      </footer>
    </main>
  );
}
