import { Link } from "react-router-dom";
import InfoShell from "./InfoShell";
import styles from "./Info.module.css";

export default function Terms() {
  return (
    <InfoShell>
      <p className={styles.eyebrow}>Terms</p>
      <h1 className={styles.title}>Terms of use</h1>
      <p className={styles.lead}>
        By using Evangadi Forum you agree to keep the space respectful,
        educational, and suitable for shared learning.
      </p>

      <section className={styles.section}>
        <h2>Educational purpose</h2>
        <p>
          This application is provided for learning and coursework. Features,
          uptime, and data retention may change as the project evolves.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Community expectations</h2>
        <ul>
          <li>Post questions and replies that help classmates learn</li>
          <li>Do not share secrets, private credentials, or harmful content</li>
          <li>Do not harass others or misuse AI features to generate abuse</li>
          <li>
            Upload only PDFs you are allowed to use for study (for example
            course materials)
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Your content</h2>
        <p>
          You remain responsible for what you post. Mentors or project admins
          may remove content that breaks these expectations or class guidelines.
        </p>
      </section>

      <section className={styles.section}>
        <h2>AI-generated assistance</h2>
        <p>
          AI answers and similarity results can be incomplete or incorrect.
          Treat them as study aids—verify important details with course
          materials, mentors, or trusted documentation.
        </p>
      </section>

      <section className={`${styles.section} ${styles.card}`}>
        <h2>Need help?</h2>
        <p>
          Read more on the <Link to="/about">About</Link> page or reach out via{" "}
          <Link to="/contact">Contact</Link>.
        </p>
      </section>
    </InfoShell>
  );
}
