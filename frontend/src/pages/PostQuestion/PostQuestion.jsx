import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { questionService } from "../../services/question/question.service";
import styles from "./PostQuestion.module.css";

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.msg ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

const MIN_TITLE_LENGTH = 5;
const MAX_TITLE_LENGTH = 255;
const MIN_CONTENT_LENGTH = 10;
const MAX_CONTENT_LENGTH = 8000;

const TRANSLATE_OPTIONS = [
  { value: "amharic", label: "Amharic (አማርኛ)" },
  { value: "tigrinya", label: "Tigrigna (ትግርኛ)" },
];

export default function PostQuestion() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [errors, setErrors] = useState({});
  const [statusError, setStatusError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [coachResult, setCoachResult] = useState(null);
  const [translateResult, setTranslateResult] = useState(null);
  const [sourceDraft, setSourceDraft] = useState(null);
  const [targetLanguage, setTargetLanguage] = useState("amharic");

  const [isCoaching, setIsCoaching] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validateForm() {
    const nextErrors = {};
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (trimmedTitle.length < MIN_TITLE_LENGTH) {
      nextErrors.title = `Title must be at least ${MIN_TITLE_LENGTH} characters.`;
    } else if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      nextErrors.title = `Title must be at most ${MAX_TITLE_LENGTH} characters.`;
    }

    if (trimmedContent.length < MIN_CONTENT_LENGTH) {
      nextErrors.content = `Question details must be at least ${MIN_CONTENT_LENGTH} characters.`;
    } else if (trimmedContent.length > MAX_CONTENT_LENGTH) {
      nextErrors.content = `Question details must be at most ${MAX_CONTENT_LENGTH} characters.`;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleGetAiFeedback() {
    setStatusError("");
    setSuccessMessage("");

    if (!validateForm()) {
      return;
    }

    setIsCoaching(true);
    try {
      const data = await questionService.generateQuestionDraftCoach({
        title: title.trim(),
        content: content.trim(),
      });
      setCoachResult(data?.data || data);
    } catch (err) {
      setStatusError(
        getErrorMessage(err, "Could not fetch AI draft feedback."),
      );
    } finally {
      setIsCoaching(false);
    }
  }

  async function handleTranslate() {
    setStatusError("");
    setSuccessMessage("");

    if (!validateForm()) {
      return;
    }

    const snapshot = {
      title: title.trim(),
      content: content.trim(),
    };

    setIsTranslating(true);
    try {
      const data = await questionService.translateQuestionDraft({
        title: snapshot.title,
        content: snapshot.content,
        language: targetLanguage,
      });
      const result = data?.data || data;
      setSourceDraft(snapshot);
      setTranslateResult(result);
      setSuccessMessage(
        "Translation ready below — check it, then apply if it looks good.",
      );
    } catch (err) {
      setStatusError(getErrorMessage(err, "Could not translate your question."));
    } finally {
      setIsTranslating(false);
    }
  }

  function applyImprovedTitle() {
    if (!coachResult?.improvedTitle) return;
    setTitle(coachResult.improvedTitle);
    setErrors((prev) => ({ ...prev, title: undefined }));
    setSuccessMessage("Improved title applied. Review it, then post when ready.");
  }

  function applyImprovedContent() {
    if (!coachResult?.improvedContent) return;
    setContent(coachResult.improvedContent);
    setErrors((prev) => ({ ...prev, content: undefined }));
    setSuccessMessage(
      "Improved details applied. Review them, then post when ready.",
    );
  }

  function applyAllImprovements() {
    if (!coachResult) return;
    if (coachResult.improvedTitle) setTitle(coachResult.improvedTitle);
    if (coachResult.improvedContent) setContent(coachResult.improvedContent);
    setErrors({});
    setSuccessMessage(
      "AI improvements applied to title and details. Review, then post.",
    );
  }

  function applyTranslatedTitle() {
    if (!translateResult?.translatedTitle) return;
    setTitle(translateResult.translatedTitle);
    setErrors((prev) => ({ ...prev, title: undefined }));
    setSuccessMessage(
      "Translated title applied. Check the form, then post when ready.",
    );
  }

  function applyTranslatedContent() {
    if (!translateResult?.translatedContent) return;
    setContent(translateResult.translatedContent);
    setErrors((prev) => ({ ...prev, content: undefined }));
    setSuccessMessage(
      "Translated details applied. Check the form, then post when ready.",
    );
  }

  function applyAllTranslation() {
    if (!translateResult) return;
    if (translateResult.translatedTitle) {
      setTitle(translateResult.translatedTitle);
    }
    if (translateResult.translatedContent) {
      setContent(translateResult.translatedContent);
    }
    setErrors({});
    setSuccessMessage(
      `Applied ${translateResult.languageLabel || "translated"} text. Review the form before posting.`,
    );
  }

  function restoreSourceDraft() {
    if (!sourceDraft) return;
    setTitle(sourceDraft.title);
    setContent(sourceDraft.content);
    setErrors({});
    setSuccessMessage("Restored your original (pre-translation) draft.");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatusError("");
    setSuccessMessage("");

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await questionService.createQuestion({
        title: title.trim(),
        content: content.trim(),
      });
      const questionHash = response?.data?.questionHash;

      setTitle("");
      setContent("");
      setErrors({});
      setCoachResult(null);
      setTranslateResult(null);
      setSourceDraft(null);

      if (questionHash) {
        navigate("/dashboard");
      } else {
        setSuccessMessage("Your question has been posted successfully.");
      }
    } catch (err) {
      setStatusError(getErrorMessage(err, "Failed to post your question."));
    } finally {
      setIsSubmitting(false);
    }
  }

  const isBusy = isCoaching || isTranslating || isSubmitting;
  const feedbackItems = Array.isArray(coachResult?.tips)
    ? coachResult.tips
    : Array.isArray(coachResult?.suggestions)
      ? coachResult.suggestions
      : [];

  return (
    <div className={styles.postQuestionPage}>
      <section className={styles.pageWrapper}>
        <div className={styles.card}>
          <header className={styles.header}>
            <h1 className={styles.title}>Ask a Question</h1>
            <p className={styles.subtitle}>
              Write a clear title and details. Use AI Feedback to improve
              grammar, or translate to Amharic / Tigrigna and check the result
              before you post.
            </p>
          </header>

          {statusError && (
            <div role="alert" className={styles.alertError}>
              {statusError}
            </div>
          )}

          {successMessage && (
            <div role="status" className={styles.alertSuccess}>
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form} noValidate>
            <div className={styles.fieldGroup}>
              <div className={styles.labelRow}>
                <label htmlFor="question-title" className={styles.label}>
                  Question Title
                </label>
                <span className={styles.counter}>
                  {title.length} / {MAX_TITLE_LENGTH} (min {MIN_TITLE_LENGTH})
                </span>
              </div>
              <input
                id="question-title"
                type="text"
                className={styles.input}
                placeholder="e.g., How do I handle async errors in Express middleware?"
                value={title}
                maxLength={MAX_TITLE_LENGTH}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isBusy}
              />
              {errors.title && (
                <span className={styles.fieldError}>{errors.title}</span>
              )}
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.labelRow}>
                <label htmlFor="question-content" className={styles.label}>
                  Question Details
                </label>
                <span className={styles.counter}>
                  {content.length} / {MAX_CONTENT_LENGTH} (min{" "}
                  {MIN_CONTENT_LENGTH})
                </span>
              </div>
              <textarea
                id="question-content"
                className={styles.textarea}
                placeholder="Include context, relevant code or error messages, and what you have already tried..."
                value={content}
                maxLength={MAX_CONTENT_LENGTH}
                onChange={(e) => setContent(e.target.value)}
                disabled={isBusy}
              />
              {errors.content && (
                <span className={styles.fieldError}>{errors.content}</span>
              )}
            </div>

            <div className={styles.actions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={handleGetAiFeedback}
                disabled={isBusy}
              >
                {isCoaching ? "Improving with AI..." : "Get AI Feedback"}
              </button>

              <button
                type="submit"
                className={styles.primaryBtn}
                disabled={isBusy}
              >
                {isSubmitting ? "Posting Question..." : "Post Question"}
              </button>
            </div>
          </form>

          <aside
            className={styles.translateBox}
            aria-label="Translation workspace"
          >
            <div className={styles.coachHeader}>
              <div>
                <h2 className={styles.translateTitle}>Translation area</h2>
                <p className={styles.translateHint}>
                  Write at least {MIN_CONTENT_LENGTH} characters in details,
                  then translate up to {MAX_CONTENT_LENGTH} characters. Check
                  the result here before applying.
                </p>
              </div>
              {translateResult && (
                <div className={styles.translateActions}>
                  {sourceDraft && (
                    <button
                      type="button"
                      className={styles.restoreBtn}
                      onClick={restoreSourceDraft}
                      disabled={isBusy}
                    >
                      Restore original
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.applyAllBtn}
                    onClick={applyAllTranslation}
                    disabled={isBusy}
                  >
                    Apply translation
                  </button>
                </div>
              )}
            </div>

            <div className={styles.translateRow}>
              <label htmlFor="translate-language" className={styles.label}>
                Translate to
              </label>
              <select
                id="translate-language"
                className={styles.select}
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                disabled={isBusy}
              >
                {TRANSLATE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={handleTranslate}
                disabled={isBusy}
              >
                {isTranslating ? "Translating..." : "Translate question"}
              </button>
            </div>

            {!translateResult && !isTranslating && (
              <div className={styles.translateEmpty}>
                <p className={styles.translateEmptyTitle}>
                  Translation preview
                </p>
                <p className={styles.translateEmptyText}>
                  Your Amharic or Tigrigna title and details will show in this
                  space so you can check them before posting.
                </p>
              </div>
            )}

            {isTranslating && (
              <div className={styles.translateEmpty} role="status">
                <p className={styles.translateEmptyTitle}>Translating…</p>
                <p className={styles.translateEmptyText}>
                  Please wait while AI prepares your{" "}
                  {targetLanguage === "tigrinya" ? "Tigrigna" : "Amharic"} draft.
                </p>
              </div>
            )}

            {translateResult && (
              <>
                {translateResult.note && (
                  <p className={styles.coachText}>{translateResult.note}</p>
                )}

                <div className={styles.compareGrid}>
                  {sourceDraft && (
                    <div className={styles.compareColumn}>
                      <p className={styles.compareLabel}>Your original</p>
                      <div
                        className={`${styles.coachBlock} ${styles.translateScroll}`}
                      >
                        <strong>Title</strong>
                        <p className={styles.coachPreview}>
                          {sourceDraft.title}
                        </p>
                      </div>
                      <div
                        className={`${styles.coachBlock} ${styles.translateScroll}`}
                      >
                        <strong>Details</strong>
                        <p className={styles.coachPreview}>
                          {sourceDraft.content}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className={styles.compareColumn}>
                    <p className={styles.compareLabel}>
                      {translateResult.languageLabel} translation
                    </p>
                    <div
                      className={`${styles.coachBlock} ${styles.translateScroll}`}
                    >
                      <div className={styles.coachBlockHeader}>
                        <strong>Title</strong>
                        <button
                          type="button"
                          className={styles.applyBtn}
                          onClick={applyTranslatedTitle}
                          disabled={isBusy}
                        >
                          Use title
                        </button>
                      </div>
                      <p className={styles.coachPreview} lang="am">
                        {translateResult.translatedTitle}
                      </p>
                    </div>
                    <div
                      className={`${styles.coachBlock} ${styles.translateScroll}`}
                    >
                      <div className={styles.coachBlockHeader}>
                        <strong>Details</strong>
                        <button
                          type="button"
                          className={styles.applyBtn}
                          onClick={applyTranslatedContent}
                          disabled={isBusy}
                        >
                          Use details
                        </button>
                      </div>
                      <p className={styles.coachPreview} lang="am">
                        {translateResult.translatedContent}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </aside>

          {coachResult && (
            <aside className={styles.coachBox} aria-label="AI Draft Coach">
              <div className={styles.coachHeader}>
                <h2 className={styles.coachTitle}>AI writing improvements</h2>
                {(coachResult.improvedTitle || coachResult.improvedContent) && (
                  <button
                    type="button"
                    className={styles.applyAllBtn}
                    onClick={applyAllImprovements}
                    disabled={isBusy}
                  >
                    Apply all to form
                  </button>
                )}
              </div>

              {coachResult.summary && (
                <p className={styles.coachText}>{coachResult.summary}</p>
              )}

              {coachResult.improvedTitle && (
                <div className={styles.coachBlock}>
                  <div className={styles.coachBlockHeader}>
                    <strong>Improved title</strong>
                    <button
                      type="button"
                      className={styles.applyBtn}
                      onClick={applyImprovedTitle}
                      disabled={isBusy}
                    >
                      Use this title
                    </button>
                  </div>
                  <p className={styles.coachPreview}>
                    {coachResult.improvedTitle}
                  </p>
                </div>
              )}

              {coachResult.improvedContent && (
                <div className={styles.coachBlock}>
                  <div className={styles.coachBlockHeader}>
                    <strong>Improved details</strong>
                    <button
                      type="button"
                      className={styles.applyBtn}
                      onClick={applyImprovedContent}
                      disabled={isBusy}
                    >
                      Use these details
                    </button>
                  </div>
                  <p className={styles.coachPreview}>
                    {coachResult.improvedContent}
                  </p>
                </div>
              )}

              {feedbackItems.length > 0 && (
                <>
                  <p className={styles.coachTipsLabel}>Extra tips</p>
                  <ul className={styles.coachList}>
                    {feedbackItems.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </>
              )}

              {!coachResult.summary &&
                !coachResult.improvedTitle &&
                !coachResult.improvedContent &&
                feedbackItems.length === 0 && (
                  <p className={styles.coachText}>
                    {typeof coachResult === "string"
                      ? coachResult
                      : JSON.stringify(coachResult, null, 2)}
                  </p>
                )}
            </aside>
          )}
        </div>
      </section>
    </div>
  );
}