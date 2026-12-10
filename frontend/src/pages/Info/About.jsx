import InfoShell from "./InfoShell";
import styles from "./Info.module.css";

export default function About() {
  return (
    <InfoShell>
      <p className={styles.eyebrow}>About</p>
      <h1 className={styles.title}>Built for Evangadi learners</h1>
      <p className={styles.lead}>
        Evangadi Forum is a practice space for technical questions, peer
        feedback, and AI-assisted search. Ask with clear context, follow your
        threads, and use the Knowledge Base when course PDFs can help.
      </p>

      <div className={styles.featureGrid}>
        <div className={styles.feature}>
          <strong>Ask with context</strong>
          <p>
            Write titles and details that others (and AI search) can understand
            so replies stay useful and on-topic.
          </p>
        </div>
        <div className={styles.feature}>
          <strong>Learn together</strong>
          <p>
            Browse the feed, filter unanswered threads, and reply when you can
            help a classmate move forward.
          </p>
        </div>
        <div className={styles.feature}>
          <strong>AI similarity search</strong>
          <p>
            From Home, run semantic search to find related discussions instead
            of relying only on exact keywords.
          </p>
        </div>
        <div className={styles.feature}>
          <strong>Knowledge Base</strong>
          <p>
            Upload or open course PDFs, search inside them, and get cited
            answers grounded in those documents.
          </p>
        </div>
      </div>

      <section className={`${styles.section} ${styles.card}`} style={{ marginTop: "1.5rem" }}>
        <h2>Who this is for</h2>
        <p>
          Learners and mentors in Evangadi programs. This build is for
          educational use—practice real forum habits while exploring RAG-powered
          document Q&amp;A.
        </p>
      </section>
    </InfoShell>
  );
}
