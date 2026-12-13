import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CircleHelp,
  Library,
  MessageSquare,
  PenSquare,
  Sparkles,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { questionService } from "../../services/question/question.service.js";
import { isAuthoredByUser, timeAgo } from "../../lib/utils";
import pageStates from "../../styles/pageStates.module.css";
import styles from "./Dashboard.module.css";

const SHORTCUTS = [
  {
    title: "New question",
    description: "Share context, errors, and what you already tried",
    path: "/questions/ask",
    Icon: PenSquare,
  },
  {
    title: "Your topics",
    description: "Filtered list of threads you authored",
    path: "/my-questions",
    Icon: Library,
  },
  {
    title: "Knowledge base",
    description: "Upload PDFs and ask AI grounded in your documents",
    path: "/rag-documents",
    Icon: BookOpen,
  },
];

const FEED_FILTERS = [
  { id: "all", label: "All" },
  { id: "unanswered", label: "Unanswered" },
  { id: "yours", label: "Yours" },
];

const FEED_SORTS = [
  { id: "newest", label: "Newest" },
  { id: "replies", label: "Most replies" },
];

function getErrorMessage(error) {
  return (
    error?.response?.data?.msg ||
    error?.response?.data?.message ||
    error?.message ||
    "Unable to load questions. Please try again."
  );
}

function getInitials(author) {
  return [author?.firstName, author?.lastName]
    .filter(Boolean)
    .map((name) => name.trim().charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getAuthorName(author) {
  return [author?.firstName, author?.lastName].filter(Boolean).join(" ");
}

export default function Dashboard() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const semanticParam = searchParams.get("semantic");
  const isSemanticSearch = semanticParam !== null;
  const semanticQuery = semanticParam?.trim() ?? "";
  const keywordSearch = searchParams.get("q")?.trim() ?? "";
  const searchTerm = isSemanticSearch ? semanticQuery : keywordSearch;
  const requestKey = JSON.stringify([
    isSemanticSearch ? "semantic" : "keyword",
    searchTerm,
  ]);

  // Match Navbar: semantic search needs at least 3 characters.
  const invalidSemanticSearch = isSemanticSearch && semanticQuery.length < 3;

  const [requestState, setRequestState] = useState(null);
  const [feedFilter, setFeedFilter] = useState("all");
  const [feedSort, setFeedSort] = useState("newest");

  useEffect(() => {
    if (invalidSemanticSearch) return undefined;

    let isCurrentRequest = true;

    const loadQuestions = async () => {
      try {
        const response = isSemanticSearch
          ? await questionService.searchQuestionsSemantic(semanticQuery)
          : await questionService.getQuestions(
              keywordSearch ? { search: keywordSearch } : {},
            );

        if (!Array.isArray(response?.data)) {
          throw new Error("The server returned an unexpected question list.");
        }

        if (isCurrentRequest) {
          setRequestState({
            key: requestKey,
            status: "success",
            questions: response.data,
            meta: response.meta,
          });
        }
      } catch (error) {
        if (isCurrentRequest) {
          setRequestState({
            key: requestKey,
            status: "error",
            message: getErrorMessage(error),
          });
        }
      }
    };

    void loadQuestions();

    return () => {
      isCurrentRequest = false;
    };
  }, [
    invalidSemanticSearch,
    isSemanticSearch,
    keywordSearch,
    requestKey,
    semanticQuery,
  ]);

  const currentResult = requestState?.key === requestKey ? requestState : null;
  const isLoading = !invalidSemanticSearch && currentResult === null;
  const errorMessage = invalidSemanticSearch
    ? "Semantic search needs at least 3 characters."
    : currentResult?.status === "error"
      ? currentResult.message
      : null;
  const questions =
    currentResult?.status === "success" ? currentResult.questions : [];

  const totalQuestions = Number(currentResult?.meta?.total ?? questions.length);
  const totalReplies = questions.reduce(
    (total, question) => total + Number(question.answerCount || 0),
    0,
  );
  const unansweredQuestions = questions.filter(
    (question) => Number(question.answerCount || 0) === 0,
  ).length;
  const yourQuestions = questions.filter((question) =>
    isAuthoredByUser(question, user),
  ).length;

  const visibleQuestions = useMemo(() => {
    let next = [...questions];

    if (feedFilter === "unanswered") {
      next = next.filter((question) => Number(question.answerCount || 0) === 0);
    } else if (feedFilter === "yours") {
      next = next.filter((question) => isAuthoredByUser(question, user));
    }

    if (feedSort === "replies") {
      next.sort(
        (a, b) => Number(b.answerCount || 0) - Number(a.answerCount || 0),
      );
    } else {
      next.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }

    return next;
  }, [feedFilter, feedSort, questions, user]);

  const firstName = user?.firstName?.trim();
  const welcomeLine = firstName
    ? `Good to see you, ${firstName}.`
    : "Welcome to the forum.";

  const stats = [
    { label: "Questions", value: totalQuestions, tone: "default" },
    { label: "Replies", value: totalReplies, tone: "default" },
    { label: "Unanswered", value: unansweredQuestions, tone: "warning" },
    { label: "Yours", value: yourQuestions, tone: "accent" },
  ];

  const feedSubtitle = isSemanticSearch
    ? "Questions ranked by meaning, not only matching words."
    : keywordSearch
      ? `Questions matching “${keywordSearch}”.`
      : "Filter by unanswered threads or jump back to yours.";
  const feedBadge = isSemanticSearch
    ? "SIMILARITY MATCHES"
    : keywordSearch
      ? "SEARCH RESULTS"
      : "LIVE FEED";

  return (
    <div className={styles.dashboard}>
      {!searchTerm && (
        <section
          className={styles.dashboard__overview}
          aria-labelledby="dashboard-welcome"
        >
          <p className={styles.dashboard__eyebrow}>Forum home</p>
          <h1 className={styles.dashboard__welcome} id="dashboard-welcome">
            {welcomeLine}
          </h1>
          <p className={styles.dashboard__intro}>
            Start a topic, revisit your own threads, or open the Knowledge Base
            to ask questions grounded in your PDFs. Search above works from any
            page once you are back on Home.
          </p>

          <nav
            className={styles.dashboard__shortcuts}
            aria-label="Forum actions"
          >
            {SHORTCUTS.map(({ title, description, path, Icon }) => (
              <Link className={styles.dashboard__shortcut} key={path} to={path}>
                <span className={styles.dashboard__shortcutIcon} aria-hidden>
                  <Icon size={20} />
                </span>
                <span className={styles.dashboard__shortcutCopy}>
                  <span className={styles.dashboard__shortcutTitle}>
                    {title}
                  </span>
                  <span className={styles.dashboard__shortcutDescription}>
                    {description}
                  </span>
                </span>
              </Link>
            ))}
          </nav>

          <aside className={styles.dashboard__tip} aria-label="Quick tip">
            <Sparkles size={16} aria-hidden />
            <p>
              Tip: use the sparkles button in the top search bar for AI
              similarity search, or open Knowledge Base to chat with your uploaded
              course PDFs.
            </p>
          </aside>

          {isLoading ? (
            <p className={styles.dashboard__snapshot} role="status">
              Loading snapshot for the list below…
            </p>
          ) : !errorMessage ? (
            <div className={styles.dashboard__snapshot}>
              <p className={styles.dashboard__snapshotCaption}>
                Snapshot of the newest threads in this feed (up to 100 from the
                API).
              </p>
              <dl className={styles.dashboard__stats}>
                {stats.map(({ label, value, tone }) => (
                  <div
                    className={`${styles.dashboard__stat} ${
                      styles[`dashboard__stat--${tone}`] || ""
                    }`}
                    key={label}
                  >
                    <dt className={styles.dashboard__statLabel}>{label}</dt>
                    <dd className={styles.dashboard__statValue}>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </section>
      )}

      <section className={styles.dashboard__feed} aria-labelledby="feed-title">
        <header className={styles.dashboard__feedHeader}>
          <div>
            <h2 className={styles.dashboard__feedTitle} id="feed-title">
              Discussion feed
            </h2>
            <p className={styles.dashboard__feedSubtitle}>{feedSubtitle}</p>
          </div>
          <span className={styles.dashboard__feedBadge}>{feedBadge}</span>
        </header>

        {!isLoading && !errorMessage && questions.length > 0 && (
          <div className={styles.dashboard__toolbar}>
            <div
              className={styles.dashboard__chipGroup}
              role="group"
              aria-label="Filter threads"
            >
              {FEED_FILTERS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.dashboard__chip} ${
                    feedFilter === id ? styles["dashboard__chip--active"] : ""
                  }`}
                  onClick={() => setFeedFilter(id)}
                  aria-pressed={feedFilter === id}
                >
                  {label}
                  {id === "unanswered" ? (
                    <span className={styles.dashboard__chipCount}>
                      {unansweredQuestions}
                    </span>
                  ) : null}
                  {id === "yours" ? (
                    <span className={styles.dashboard__chipCount}>
                      {yourQuestions}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
            <div
              className={styles.dashboard__chipGroup}
              role="group"
              aria-label="Sort threads"
            >
              {FEED_SORTS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.dashboard__chip} ${
                    feedSort === id ? styles["dashboard__chip--active"] : ""
                  }`}
                  onClick={() => setFeedSort(id)}
                  aria-pressed={feedSort === id}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {isLoading ? (
          <div
            className={`${pageStates.pageStates__message} ${pageStates["pageStates__message--loading"]}`}
            role="status"
          >
            Loading recent questions…
          </div>
        ) : errorMessage ? (
          <div
            className={`${pageStates.pageStates__message} ${pageStates["pageStates__message--error"]}`}
            role="alert"
          >
            {invalidSemanticSearch
              ? errorMessage
              : `Failed to load questions. ${errorMessage}`}
          </div>
        ) : questions.length === 0 ? (
          <div className={styles.dashboard__empty} role="status">
            <CircleHelp size={28} aria-hidden />
            <h3>
              {searchTerm
                ? "No questions match this search"
                : "No questions yet"}
            </h3>
            <p>
              {searchTerm
                ? "Try a shorter keyword search, or switch to AI similarity search from the top bar."
                : "Be the first to start a thread, or upload a PDF to the Knowledge Base."}
            </p>
            <div className={styles.dashboard__emptyActions}>
              <Link className={styles.dashboard__primaryAction} to="/questions/ask">
                Ask a question
              </Link>
              <Link
                className={styles.dashboard__secondaryAction}
                to="/rag-documents"
              >
                Open Knowledge Base
              </Link>
            </div>
          </div>
        ) : visibleQuestions.length === 0 ? (
          <div className={styles.dashboard__empty} role="status">
            <MessageSquare size={28} aria-hidden />
            <h3>No threads in this filter</h3>
            <p>Try “All” or clear the current filter to see more discussions.</p>
            <button
              type="button"
              className={styles.dashboard__secondaryAction}
              onClick={() => setFeedFilter("all")}
            >
              Show all threads
            </button>
          </div>
        ) : (
          <div className={styles.dashboard__questionList}>
            {visibleQuestions.map((question) => {
              const isMine = isAuthoredByUser(question, user);
              const authorName =
                getAuthorName(question.author) || "Community member";
              const excerpt =
                typeof question.content === "string"
                  ? question.content.replace(/\s+/g, " ").trim()
                  : "";
              const replyCount = Number(question.answerCount || 0);
              const needsReply = replyCount === 0;

              return (
                <Link
                  className={`${styles.dashboard__question} ${
                    isMine ? styles["dashboard__question--mine"] : ""
                  } ${needsReply ? styles["dashboard__question--open"] : ""}`}
                  key={question.id}
                  to={`/question/${encodeURIComponent(question.questionHash)}`}
                >
                  <span className={styles.dashboard__avatar} aria-hidden>
                    {getInitials(question.author) || "?"}
                  </span>
                  <span className={styles.dashboard__questionBody}>
                    <span className={styles.dashboard__questionHeading}>
                      <span className={styles.dashboard__questionTitle}>
                        {question.title}
                      </span>
                      <span className={styles.dashboard__badges}>
                        {needsReply && (
                          <span className={styles.dashboard__openBadge}>
                            Needs reply
                          </span>
                        )}
                        {isMine && (
                          <span className={styles.dashboard__yoursBadge}>
                            Yours
                          </span>
                        )}
                      </span>
                    </span>
                    {excerpt && (
                      <span className={styles.dashboard__questionExcerpt}>
                        {excerpt}
                      </span>
                    )}
                    <span className={styles.dashboard__questionMeta}>
                      <span className={styles.dashboard__replyCount}>
                        <MessageSquare size={13} aria-hidden />
                        {replyCount} {replyCount === 1 ? "reply" : "replies"}
                      </span>
                      <span>
                        {timeAgo(question.createdAt)} by{" "}
                        {isMine ? "You" : authorName}
                      </span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
