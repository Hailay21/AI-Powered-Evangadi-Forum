<<<<<<< HEAD
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { useAuth } from "../../contexts/AuthContext";
import { questionService } from "../../services/question/question.service";
// import { answerService } from "../../services/answer/answer.service";
=======
// added code for update answer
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
// end her
import ReactMarkdown from "react-markdown";
import { useAuth } from "../../contexts/AuthContext";
import { questionService } from "../../services/question/question.service";
import { answerService } from "../../services/answer/answer.service";
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
import styles from "./QuestionDetail.module.css";

export default function QuestionDetail() {
  const { questionHash } = useParams();
  const { user } = useAuth();
<<<<<<< HEAD
  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [answerText, setAnswerText] = useState("");
  const [fitResult, setFitResult] = useState(null);
  const [loadedQuestionHash, setLoadedQuestionHash] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState("");
  const isLoading = loadedQuestionHash !== questionHash;

  useEffect(() => {
    let mounted = true;
    questionService
      .getSingleQuestion(questionHash)
=======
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

  // Text Editor
  const answerTextareaRef = useRef(null);
  const [error, setError] = useState("");
  const isLoading = loadedQuestionHash !== questionHash;

  // =====================================
  // 1. FETCH SINGLE QUESTION AND ANSWERS
  // =====================================
  useEffect(() => {
    // add: this code ensures that we only fetch the question when the questionHash changes, and it handles the case where questionHash is undefined or null.
    if (!questionHash) {
      setQuestion(null);
      setAnswers([]);
      setError("Question hash is missing from the URL.");
      setLoadedQuestionHash(questionHash);
      return;
    }
    let mounted = true;
    questionService
      .getSingleQuestion(questionHash)

>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
      .then((response) => {
        if (!mounted) return;
        setQuestion(response.question);
        setAnswers(response.answers || []);
<<<<<<< HEAD
=======
        setAiAnswer(null);
        setAiNote("");
        setAiError("");
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
        setError("");
      })
      .catch((err) => {
        if (!mounted) return;
        setQuestion(null);
        setAnswers([]);
<<<<<<< HEAD
=======
        setAiAnswer(null);
        setAiNote("");
        setAiError("");
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
        setError(
          err.response?.data?.msg ||
            err.response?.data?.message ||
            "Unable to load this question.",
        );
      })
      .finally(() => mounted && setLoadedQuestionHash(questionHash));
    return () => {
      mounted = false;
    };
  }, [questionHash]);

<<<<<<< HEAD
  const checkFit = async () => {
    setError("");
=======
  // Fetch AI-powered related questions
  useEffect(() => {
    let mounted = true;

    const fetchRelatedQuestions = async () => {
      try {
        setIsLoadingRelated(true);

        const response = await questionService.getSimilarQuestions(
          questionHash,
          5,
        );

        if (mounted) {
          setRelatedQuestions(
            Array.isArray(response.data) ? response.data : [],
          );
        }
      } catch (error) {
        console.error("Related questions error:", error);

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

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    const selectedText = answerText.slice(start, end) || placeholder;

    const newText =
      answerText.slice(0, start) +
      before +
      selectedText +
      after +
      answerText.slice(end);

    setAnswerText(newText);

    requestAnimationFrame(() => {
      textarea.focus();

      const cursorStart = start + before.length;

      textarea.setSelectionRange(
        cursorStart,
        cursorStart + selectedText.length,
      );
    });
  };

  const applyLinePrefix = (prefix) => {
    const textarea = answerTextareaRef.current;

    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    const lineStart = answerText.lastIndexOf("\n", start - 1) + 1;

    const nextBreak = answerText.indexOf("\n", end);

    const lineEnd = nextBreak === -1 ? answerText.length : nextBreak;

    const selectedText = answerText.slice(lineStart, lineEnd);

    const formattedText = selectedText
      .split("\n")
      .map((line, index) =>
        prefix === "1. " ? `${index + 1}. ${line}` : `${prefix}${line}`,
      )
      .join("\n");

    const newText =
      answerText.slice(0, lineStart) +
      formattedText +
      answerText.slice(lineEnd);

    setAnswerText(newText);

    requestAnimationFrame(() => {
      textarea.focus();

      textarea.setSelectionRange(lineStart, lineStart + formattedText.length);
    });
  };

  // =====================================
  // 4. CHECK ANSWER FIT
  // =====================================

  const checkFit = async () => {
    setError("");

>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
    if (answerText.trim().length < 20) {
      setError("Answer text must be at least 20 characters.");
      return;
    }
<<<<<<< HEAD
    setIsChecking(true);
=======

    setIsChecking(true);

>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
    try {
      const response = await questionService.assessAnswerFit(
        questionHash,
        answerText,
      );
<<<<<<< HEAD
=======

>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
      setFitResult(response.data);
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

<<<<<<< HEAD
  const postAnswer = async (event) => {
    event.preventDefault();
    setError("");
=======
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
  };

  // =====================================
  // 5. POST ANSWER
  // =====================================

  const postAnswer = async (event) => {
    event.preventDefault();
    setError("");

>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
    if (answerText.trim().length < 20) {
      setError("Answer text must be at least 20 characters.");
      return;
    }
<<<<<<< HEAD
    setIsSubmitting(true);
    try {
      const response = await answerService.postAnswer(question.id, answerText);
      setAnswers((current) => [response.data, ...current]);
=======

    setIsSubmitting(true);

    try {
      const response = await answerService.postAnswer(question.id, answerText);

      setAnswers((current) => [response.data, ...current]);

>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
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

<<<<<<< HEAD
  if (isLoading) return <p className={styles.state}>Loading question...</p>;
  if (error && !question)
=======
  // =====================================
  // 6. EDIT ANSWER
  // =====================================

  const startEditingAnswer = (answer) => {
    setEditingAnswerId(answer.id);
    setEditAnswerText(answer.content);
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

      setAnswers((current) =>
        current.map((answer) =>
          answer.id === answerId ? response.data : answer,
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
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
    return (
      <p className={styles.error} role="alert">
        {error}
      </p>
    );
<<<<<<< HEAD
  if (!question) return <p className={styles.state}>Question not found.</p>;

  const isOwner = Number(user?.id) === Number(question.author?.id);

  return (
    <div className={styles.page}>
      <article className={styles.question}>
        <p className={styles.eyebrow}>Question</p>
        <h2>{question.title}</h2>
        <div className={styles.markdown}>
          <ReactMarkdown>{question.content}</ReactMarkdown>
        </div>
        <small className={styles.byline}>
          Asked by {question.author?.firstName} {question.author?.lastName}
        </small>
      </article>
      <section className={styles.answers}>
        <header className={styles.sectionHeader}>
          <h3>Answers</h3>
          <span>{answers.length}</span>
        </header>
        {answers.length === 0 && (
          <p className={styles.empty}>No answers yet. Be the first to help.</p>
        )}
        {answers.map((answer) => (
          <article key={answer.id} className={styles.answer}>
            <div className={styles.markdown}>
              <ReactMarkdown>{answer.content}</ReactMarkdown>
            </div>
            <small className={styles.byline}>
              {answer.author?.firstName} {answer.author?.lastName}
            </small>
          </article>
        ))}
      </section>
      {isOwner ? (
        <p className={styles.notice}>You cannot answer your own question.</p>
      ) : (
        <form onSubmit={postAnswer} className={styles.answerForm}>
          <h3>Your answer</h3>
          <p>Share a clear, relevant response. Markdown is supported.</p>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <label className={styles.srOnly} htmlFor="answer-content">
            Write your answer
          </label>
          <textarea
            id="answer-content"
            value={answerText}
            onChange={(event) => setAnswerText(event.target.value)}
            rows={8}
            minLength={20}
            required
            placeholder="Write an answer that addresses the question..."
          />
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={checkFit}
              disabled={isChecking || isSubmitting}
            >
              {isChecking ? "Checking..." : "Check answer fit"}
            </button>
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={isSubmitting || isChecking}
            >
              {isSubmitting ? "Posting..." : "Post answer"}
            </button>
          </div>
          {fitResult && (
            <div
              className={`${styles.fitResult} ${styles[`fitResult--${fitResult.level}`] || ""}`}
            >
              <strong>Answer fit: {fitResult.level}</strong>
              <p>{fitResult.note}</p>
            </div>
          )}
        </form>
      )}
=======
  }

  if (!question) {
    return <p className={styles.state}>Question not found.</p>;
  }

  const isOwner = Number(user?.id) === Number(question.author?.id);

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
                <article className={styles.aiAnswerCard}>
                  <div className={styles.markdown}>
                    <ReactMarkdown>{aiAnswer}</ReactMarkdown>
                  </div>
                  {aiNote && <p className={styles.aiAnswerNote}>{aiNote}</p>}
                  <div className={styles.aiAnswerActions}>
                    <small className={styles.byline}>Generated by AI</small>
                    {!isOwner && (
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={useAiAnswerInForm}
                      >
                        Use in your reply
                      </button>
                    )}
                  </div>
                </article>
              )}
            </section>

            {/* ANSWERS */}
            <section className={styles.answers}>
              <header className={styles.sectionHeader}>
                <h3>Community answers</h3>
                <span>{answers.length}</span>
              </header>

              {answers.length === 0 && (
                <p className={styles.empty}>
                  No community answers yet. Use AI answer above, or wait for a
                  classmate to reply.
                </p>
              )}

              {answers.map((answer) => {
                const canEditAnswer =
                  Number(user?.id) === Number(answer.author?.id);

                return (
                  <article key={answer.id} className={styles.answer}>
                    {editingAnswerId === answer.id ? (
                      <form
                        onSubmit={(event) => saveEditedAnswer(event, answer.id)}
                        className={styles.editAnswerForm}
                      >
                        <label htmlFor={`edit-answer-${answer.id}`}>
                          Edit your answer
                        </label>

                        <textarea
                          id={`edit-answer-${answer.id}`}
                          value={editAnswerText}
                          onChange={(event) =>
                            setEditAnswerText(event.target.value)
                          }
                          rows={6}
                          minLength={20}
                          required
                        />

                        {error && (
                          <p className={styles.error} role="alert">
                            {error}
                          </p>
                        )}

                        <div className={styles.actions}>
                          <button
                            type="button"
                            className={styles.secondaryButton}
                            onClick={cancelEditingAnswer}
                            disabled={isUpdatingAnswer}
                          >
                            Cancel
                          </button>

                          <button
                            type="submit"
                            className={styles.primaryButton}
                            disabled={isUpdatingAnswer}
                          >
                            {isUpdatingAnswer ? "Saving..." : "Save Changes"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className={styles.markdown}>
                          <ReactMarkdown>{answer.content}</ReactMarkdown>
                        </div>

                        <small className={styles.byline}>
                          {answer.author?.firstName} {answer.author?.lastName}
                        </small>

                        {canEditAnswer && (
                          <div className={styles.answerActions}>
                            <button
                              type="button"
                              className={styles.secondaryButton}
                              onClick={() => startEditingAnswer(answer)}
                            >
                              Edit Answer
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </article>
                );
              })}
            </section>

            {/* ANSWER FORM */}
            {isOwner ? (
              <p className={styles.notice}>
                You cannot post a community answer on your own question. You can
                still use <strong>Get AI answer</strong> above for a study-aid
                reply.
              </p>
            ) : (
              <form onSubmit={postAnswer} className={styles.answerForm}>
                <h3>Your answer</h3>

                <p>Share a clear, relevant response. Markdown is supported.</p>

                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}

                {/* TEXT EDITOR TOOLBAR */}
                <div className={styles.toolbar}>
                  <button
                    type="button"
                    title="Bold"
                    className={styles.toolbarButton}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyMarkdown("**", "**")}
                  >
                    <Bold size={18} />
                  </button>

                  <button
                    type="button"
                    title="Italic"
                    className={styles.toolbarButton}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyMarkdown("*", "*")}
                  >
                    <Italic size={18} />
                  </button>

                  <button
                    type="button"
                    title="Code"
                    className={styles.toolbarButton}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyMarkdown("`", "`", "code")}
                  >
                    <Code2 size={18} />
                  </button>

                  <button
                    type="button"
                    title="Heading"
                    className={styles.toolbarButton}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyLinePrefix("## ")}
                  >
                    <Heading2 size={18} />
                  </button>

                  <button
                    type="button"
                    title="Bullet list"
                    className={styles.toolbarButton}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyLinePrefix("- ")}
                  >
                    <List size={18} />
                  </button>

                  <button
                    type="button"
                    title="Numbered list"
                    className={styles.toolbarButton}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyLinePrefix("1. ")}
                  >
                    <ListOrdered size={18} />
                  </button>

                  <button
                    type="button"
                    title="Quote"
                    className={styles.toolbarButton}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyLinePrefix("> ")}
                  >
                    <Quote size={18} />
                  </button>
                </div>

                <label className={styles.srOnly} htmlFor="answer-content">
                  Write your answer
                </label>

                <textarea
                  ref={answerTextareaRef}
                  id="answer-content"
                  value={answerText}
                  onChange={(event) => setAnswerText(event.target.value)}
                  rows={8}
                  minLength={20}
                  required
                  placeholder="Write an answer that addresses the question..."
                />

                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={checkFit}
                    disabled={isChecking || isSubmitting}
                  >
                    {isChecking ? "Checking..." : "Check answer fit"}
                  </button>

                  <button
                    type="submit"
                    className={styles.primaryButton}
                    disabled={isSubmitting || isChecking}
                  >
                    {isSubmitting ? "Posting..." : "Post answer"}
                  </button>
                </div>

                {fitResult && (
                  <div
                    className={`${styles.fitResult} ${
                      styles[`fitResult--${fitResult.level}`] || ""
                    }`}
                  >
                    <strong>Answer fit: {fitResult.level}</strong>

                    <p>{fitResult.note}</p>
                  </div>
                )}
              </form>
            )}
          </main>

          {/* RIGHT SIDE: RELATED QUESTIONS */}
          <aside className={styles.relatedSidebar}>
            <h3 className={styles.sidebarTitle}>Related Questions</h3>

            {isLoadingRelated ? (
              <p>Loading related questions...</p>
            ) : relatedQuestions.length > 0 ? (
              relatedQuestions.map((item) => (
                <div key={item.id} className={styles.relatedItem}>
                  <Link
                    to={`/question/${question.question_hash}`}
                    state={{ from: location.pathname }}
                  >
                    {question.title}
                  </Link>

                  <small>{item.answerCount ?? 0} answers</small>
                </div>
              ))
            ) : (
              <p className={styles.empty}>No related questions found.</p>
            )}

            <div className={styles.sidebarFooter}>
              <strong>Explore more questions!</strong>
              <p>Discover more answers from the community.</p>

              <Link to="/dashboard" className={styles.browseButton}>
                Browse All Questions →
              </Link>
            </div>
          </aside>
        </div>
      </div>
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
    </div>
  );
}
