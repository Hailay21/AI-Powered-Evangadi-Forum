import { Link } from "react-router-dom";
import InfoShell from "./InfoShell";
import styles from "./Info.module.css";

export default function Privacy() {
  return (
    <InfoShell>
      <p className={styles.eyebrow}>Privacy</p>
      <h1 className={styles.title}>How we handle your information</h1>
      <p className={styles.lead}>
        This educational project stores only what you need to use the forum. We
        do not sell personal data.
      </p>

      <section className={styles.section}>
        <h2>Account information</h2>
        <p>
          When you register, we store your name, email, and a securely hashed
          password so you can sign in and be identified on questions and
          replies.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Content you post</h2>
        <ul>
          <li>Questions, answers, and related thread data you submit</li>
          <li>
            PDFs you upload to the Knowledge Base for document search and AI
            answers
          </li>
          <li>Search queries you run inside the app</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>AI and document features</h2>
        <p>
          Semantic search and Knowledge Base answers may send relevant text
          snippets to the configured AI provider so the app can return similar
          threads or cited replies. Prefer course-appropriate documents and
          avoid uploading sensitive personal files.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Session and security</h2>
        <p>
          Authentication uses tokens stored in your browser for the active
          session. Sign out on shared computers when you are finished.
        </p>
      </section>

      <section className={`${styles.section} ${styles.card}`}>
        <h2>Questions about privacy</h2>
        <p>
          For this class project, contact your mentors or use the{" "}
          <Link to="/contact">Contact</Link> page if something looks incorrect
          in your account data.
        </p>
      </section>
    </InfoShell>
  );
}
