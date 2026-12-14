import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Bold,
  Italic,
  Code2,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Sparkles,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useAuth } from "../../contexts/AuthContext";
import { questionService } from "../../services/question/question.service";
import { answerService } from "../../services/answer/answer.service";
import styles from "./QuestionDetail.module.css";

export default function QuestionDetail() {
  const { questionHash } = useParams();
  const { user } = useAuth();

  // Question and answer states
  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [answerText, setAnswerText] = useState("");

  // Answer editing states
  const [editingAnswerId, setEditingAnswerId] = useState(null);
  const [editAnswerText, setEditAnswerText] = useState("");
  const [isUpdatingAnswer, setIsUpdatingAnswer] = useState(false);

  // Related questions states
  const [relatedQuestions, setRelatedQuestions] = useState([]);
  const [isLoadingRelated, setIsLoadingRelated] = useState(false);

  // Other states
  const [loadedQuestionHash, setLoadedQuestionHash] = useState(null);
  const [fitResult, setFitResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [aiAnswer, setAiAnswer] = useState(null);
  const [aiNote, setAiNote] = useState("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState("");

  // Text editor and error states
  const answerTextareaRef = useRef(null);
  const [error, setError] = useState("");
  const isLoading = loadedQuestionHash !== questionHash;

  // =====================================
  // 1. FETCH SINGLE QUESTION AND ANSWERS
  // =====================================
  useEffect(() => {
    if (!questionHash) {
      setQuestion(null);
      setAnswers([]);
      setEditingAnswerId(null);
      setEditAnswerText("");
      setError("Question hash is missing from the URL.");
      setLoadedQuestionHash(questionHash);
      return;
    }

    let mounted = true;

    questionService
      .getSingleQuestion(questionHash)
      .then((response) => {
        if (!mounted) return;
        setQuestion(response.question);
        setAnswers(response.answers || []);
        setEditingAnswerId(null);
        setEditAnswerText("");
        setAiAnswer(null);
        setAiNote("");
        setAiError("");
        setFitResult(null);
        setError("");
      })
      .catch((err) => {
        if (!mounted) return;
        setQuestion(null);
        setAnswers([]);
        setAiAnswer(null);
        setAiNote("");
        setAiError("");
        setError(
          err.response?.data?.msg ||
            err.response?.data?.message ||
            "Unable to load this question.",
        );
      })
      .finally(() => {
        if (mounted) setLoadedQuestionHash(questionHash);
      });

    return () => {
      mounted = false;
    };
  }, [questionHash]);

  // =====================================
  // 2. FETCH AI-POWERED RELATED QUESTIONS
  // =====================================
  useEffect(() => {
    if (!questionHash) {
      setRelatedQuestions([]);
      setIsLoadingRelated(false);
      return;
    }

    let mounted = true;

    const fetchRelatedQuestions = async () => {
      try {
        setIsLoadingRelated(true);
        const response = await questionService.getSimilarQuestions(
          questionHash,
          5,
        );
        if (mounted) {
          const list = Array.isArray(response?.data)
            ? response.data
            : Array.isArray(response)
              ? response
              : [];
          setRelatedQuestions(list);
        }
      } catch (err) {
        console.error("Related questions error:", err);
        if (mounted) {
          setRelatedQuestions([]);
        }
      } finally {
        if (mounted) {
          setIsLoadingRelated(false);
        }
      }
    };

    fetchRelatedQuestions();

    return () => {
      mounted = false;
    };
  }, [questionHash]);

  // =====================================
  // 3. TEXT EDITOR FORMATTING
  // =====================================
  const applyMarkdown = (before, after = before, placeholder = "text") => {
    const textarea = answerTextareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;

    setAnswerText((prev) => {
      const selectedText = prev.slice(start, end) || placeholder;
      const updated =
        prev.slice(0, start) + before + selectedText + after + prev.slice(end);

      requestAnimationFrame(() => {
        textarea.focus();
        const cursorStart = start + before.length;
        textarea.setSelectionRange(cursorStart, cursorStart + selectedText.length);
      });

      return updated;
    });
  };

  const applyLinePrefix = (prefix) => {
    const textarea = answerTextareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;

    setAnswerText((prev) => {
      const lineStart = prev.lastIndexOf("\n", start - 1) + 1;
      const nextBreak = prev.indexOf("\n", end);
      const lineEnd = nextBreak === -1 ? prev.length : nextBreak;

      const selectedText = prev.slice(lineStart, lineEnd);
      const formattedText = selectedText
        .split("\n")
        .map((line, index) =>
          prefix === "1. " ? `${index + 1}. ${line}` : `${prefix}${line}`,
        )
        .join("\n");

      const updated =
        prev.slice(0, lineStart) + formattedText + prev.slice(lineEnd);

      requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(lineStart, lineStart + formattedText.length);
      });

      return updated;
    });
  };

  // =====================================
  // 4. CHECK ANSWER FIT
  // =====================================
  const checkFit = async () => {
    setError("");

    if (answerText.trim().length < 20) {
      setError("Answer text must be at least 20 characters.");
      return;
    }

    setIsChecking(true);

    try {
      const response = await questionService.assessAnswerFit(
        questionHash,
        answerText,
      );
      setFitResult(response?.data || response);
    } catch (err) {
      setError(
        err.response?.data?.msg ||
          err.response?.data?.message ||
          "Unable to assess answer fit.",
      );
    } finally {
      setIsChecking(false);
    }
  };

  // =====================================
  // 4b. AI ANSWER FOR THIS QUESTION
  // =====================================
  const generateAiAnswer = async () => {
    setAiError("");
    setIsGeneratingAi(true);
    try {
      const response = await questionService.generateAiAnswer(questionHash);
      const data = response?.data || response;
      setAiAnswer(data?.answer || "");
      setAiNote(data?.note || "");
    } catch (err) {
      setAiAnswer(null);
      setAiNote("");
      setAiError(
        err.response?.data?.msg ||
          err.response?.data?.message ||
          "Unable to generate an AI answer right now.",
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const useAiAnswerInForm = () => {
    if (!aiAnswer) return;
    setAnswerText(aiAnswer);
    setError("");
    answerTextareaRef.current?.focus();
  };

  // =====================================
  // 5. POST ANSWER
  // =====================================
  const postAnswer = async (event) => {
    event.preventDefault();
    setError("");

    if (answerText.trim().length < 20) {
      setError("Answer text must be at least 20 characters.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await answerService.postAnswer(question.id, answerText);
      const createdAnswer = response?.data?.answer || response?.data;

      if (createdAnswer) {
        setAnswers((current) => [createdAnswer, ...current]);
      }

      setAnswerText("");
      setFitResult(null);
    } catch (err) {
      setError(
        err.response?.data?.msg ||
          err.response?.data?.message ||
          "Unable to post the answer.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // =====================================
  // 6. EDIT & UPDATE ANSWER
  // =====================================
  const startEditingAnswer = (answer) => {
    setEditingAnswerId(answer.id);
    setEditAnswerText(answer.content || "");
    setError("");
  };

  const cancelEditingAnswer = () => {
    setEditingAnswerId(null);
    setEditAnswerText("");
    setError("");
  };

  const saveEditedAnswer = async (event, answerId) => {
    event.preventDefault();
    setError("");

    if (editAnswerText.trim().length < 20) {
      setError("Answer must be at least 20 characters.");
      return;
    }

    setIsUpdatingAnswer(true);

    try {
      const response = await answerService.updateAnswer(
        answerId,
        editAnswerText,
      );
      const updatedAnswer = response?.data?.answer || response?.data;

      setAnswers((current) =>
        current.map((answer) =>
          answer.id === answerId
            ? updatedAnswer || { ...answer, content: editAnswerText }
            : answer,
        ),
      );

      setEditingAnswerId(null);
      setEditAnswerText("");
    } catch (err) {
      setError(
        err.response?.data?.msg ||
          err.response?.data?.message ||
          "Unable to update your answer.",
      );
    } finally {
      setIsUpdatingAnswer(false);
    }
  };

  // =====================================
  // 7. LOADING AND ERROR STATES
  // =====================================
  if (isLoading) {
    return <p className={styles.state}>Loading question...</p>;
  }

  if (error && !question) {
    return (
      <p className={styles.error} role="alert">
        {error}
      </p>
    );
  }

  if (!question) {
    return <p className={styles.state}>Question not found.</p>;
  }

  const isQuestionOwner =
    user?.id != null && Number(user.id) === Number(question.author?.id);

  // =====================================
  // 8. MAIN PAGE UI
  // =====================================
  return (
    <div className={styles.questionPage}>
      <div className={styles.page}>
        <div className={styles.detailLayout}>
          {/* LEFT SIDE */}
          <main className={styles.mainContent}>
            {/* QUESTION DETAILS */}
            <article className={styles.question}>
              <p className={styles.eyebrow}>Question</p>

              <h2>{question.title}</h2>

              <div className={styles.markdown}>
                <ReactMarkdown>{question.content}</ReactMarkdown>
              </div>

              <small className={styles.byline}>
                Asked by {question.author?.firstName}{" "}
                {question.author?.lastName}
                {isQuestionOwner ? " (You)" : ""}
              </small>
            </article>

            {/* AI ANSWER */}
            <section className={styles.aiAnswerSection} aria-label="AI answer">
              <header className={styles.aiAnswerHeader}>
                <div>
                  <h3 className={styles.aiAnswerTitle}>
                    <Sparkles size={18} aria-hidden />
                    AI answer
                  </h3>
                  <p className={styles.aiAnswerSubtitle}>
                    Get a study-aid reply based on this question. Community
                    answers stay below.
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.aiAnswerButton}
                  onClick={generateAiAnswer}
                  disabled={isGeneratingAi}
                >
                  {isGeneratingAi
                    ? "Generating..."
                    : aiAnswer
                      ? "Regenerate AI answer"
                      : "Get AI answer"}
                </button>
              </header>

              {aiError && (
                <p className={styles.error} role="alert">
                  {aiError}
                </p>
              )}

              {!aiAnswer && !isGeneratingAi && !aiError && (
                <p className={styles.aiAnswerEmpty}>
                  No AI answer yet. Click “Get AI answer” to generate one from
                  your question title and details.
                </p>
              )}

              {isGeneratingAi && (
                <p className={styles.aiAnswerEmpty} role="status">
                  Writing an AI reply for this question…
                </p>
              )}

              {aiAnswer && !isGeneratingAi && (
                <div className={styles.aiAnswerBody}>
                  <div className={styles.markdown}>
                    <ReactMarkdown>{aiAnswer}</ReactMarkdown>
                  </div>
                  {aiNote && <p className={styles.aiNote}>{aiNote}</p>}
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={useAiAnswerInForm}
                  >
                    Use in answer editor
                  </button>
                </div>
              )}
            </section>

            {/* POST NEW ANSWER */}
            <section className={styles.answerFormSection}>
              <h3>Your Answer</h3>

              {error && editingAnswerId === null && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}

              <form onSubmit={postAnswer} className={styles.answerForm}>
                <div className={styles.toolbar} role="toolbar" aria-label="Formatting">
                  <button
                    type="button"
                    onClick={() => applyMarkdown("**", "**", "bold text")}
                    title="Bold"
                  >
                    <Bold size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMarkdown("*", "*", "italic text")}
                    title="Italic"
                  >
                    <Italic size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMarkdown("`", "`", "code")}
                    title="Inline code"
                  >
                    <Code2 size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyLinePrefix("## ")}
                    title="Heading"
                  >
                    <Heading2 size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyLinePrefix("- ")}
                    title="Bulleted list"
                  >
                    <List size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyLinePrefix("1. ")}
                    title="Numbered list"
                  >
                    <ListOrdered size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyLinePrefix("> ")}
                    title="Quote"
                  >
                    <Quote size={16} />
                  </button>
                </div>

                <textarea
                  ref={answerTextareaRef}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Write your answer here (at least 20 characters)..."
                  rows={6}
                  className={styles.textarea}
                />

                {fitResult && (
                  <div className={styles.fitResult}>
                    <strong>Answer Fit Check:</strong>{" "}
                    {typeof fitResult === "string"
                      ? fitResult
                      : fitResult.feedback || JSON.stringify(fitResult)}
                  </div>
                )}

                <div className={styles.formActions}>
                  <button
                    type="button"
                    onClick={checkFit}
                    disabled={isChecking || isSubmitting}
                    className={styles.secondaryButton}
                  >
                    {isChecking ? "Checking fit..." : "Check Answer Fit"}
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting || isChecking}
                    className={styles.primaryButton}
                  >
                    {isSubmitting ? "Posting..." : "Post Answer"}
                  </button>
                </div>
              </form>
            </section>

            {/* ANSWERS LIST */}
            <section className={styles.answersSection}>
              <h3>Answers ({answers.length})</h3>

              {answers.length === 0 ? (
                <p className={styles.emptyState}>
                  No answers yet. Be the first to answer this question.
                </p>
              ) : (
                <ul className={styles.answersList}>
                  {answers.map((answer) => {
                    const isAnswerOwner =
                      user?.id != null &&
                      Number(user.id) ===
                        Number(answer.author?.id ?? answer.userId ?? answer.user_id);
                    const isEditingThis = editingAnswerId === answer.id;

                    return (
                      <li key={answer.id} className={styles.answerItem}>
                        {isEditingThis ? (
                          <form
                            onSubmit={(e) => saveEditedAnswer(e, answer.id)}
                            className={styles.editForm}
                          >
                            {error && (
                              <p className={styles.error} role="alert">
                                {error}
                              </p>
                            )}
                            <textarea
                              value={editAnswerText}
                              onChange={(e) => setEditAnswerText(e.target.value)}
                              rows={5}
                              className={styles.textarea}
                            />
                            <div className={styles.formActions}>
                              <button
                                type="submit"
                                disabled={isUpdatingAnswer}
                                className={styles.primaryButton}
                              >
                                {isUpdatingAnswer ? "Saving..." : "Save Changes"}
                              </button>
                              <button
                                type="button"
                                onClick={cancelEditingAnswer}
                                disabled={isUpdatingAnswer}
                                className={styles.secondaryButton}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className={styles.markdown}>
                              <ReactMarkdown>{answer.content}</ReactMarkdown>
                            </div>
                            <div className={styles.answerFooter}>
                              <small className={styles.byline}>
                                Answered by{" "}
                                {answer.author?.firstName ||
                                  answer.firstName ||
                                  "User"}{" "}
                                {answer.author?.lastName ||
                                  answer.lastName ||
                                  ""}
                              </small>
                              {isAnswerOwner && (
                                <button
                                  type="button"
                                  onClick={() => startEditingAnswer(answer)}
                                  className={styles.editButton}
                                >
                                  Edit
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </main>

          {/* RIGHT SIDEBAR: RELATED QUESTIONS */}
          <aside className={styles.sidebar} aria-label="Related questions">
            <h3>Related Questions</h3>

            {isLoadingRelated ? (
              <p className={styles.state}>Loading related questions...</p>
            ) : relatedQuestions.length === 0 ? (
              <p className={styles.emptyState}>No related questions found.</p>
            ) : (
              <ul className={styles.relatedList}>
                {relatedQuestions.map((item) => {
                  const hash = item.questionHash || item.question_id || item.id;
                  return (
                    <li key={hash} className={styles.relatedItem}>
                      <Link to={`/questions/${hash}`}>{item.title}</Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}