import { useState } from "react";
import { Link } from "react-router-dom";
import InfoShell from "./InfoShell";
import styles from "./Info.module.css";

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <InfoShell>
      <p className={styles.eyebrow}>Contact</p>
      <h1 className={styles.title}>Get in touch</h1>
      <p className={styles.lead}>
        Questions about the forum, Knowledge Base, or your account? Send a note
        here. For class issues, your Evangadi mentors are still the first stop.
      </p>

      {submitted ? (
        <div className={styles.success} role="status">
          <h2>Thanks, {name.trim().split(" ")[0] || "there"}.</h2>
          <p>
            Your message was recorded in this demo form. A mentor or teammate
            can follow up using <strong>{email.trim()}</strong>. You can also
            keep asking in the{" "}
            <Link to="/dashboard">forum feed</Link>.
          </p>
        </div>
      ) : (
        <form className={`${styles.form} ${styles.card}`} onSubmit={handleSubmit}>
          <label className={styles.label}>
            Name
            <input
              className={styles.input}
              type="text"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Your name"
            />
          </label>

          <label className={styles.label}>
            Email
            <input
              className={styles.input}
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </label>

          <label className={styles.label}>
            Message
            <textarea
              className={styles.textarea}
              name="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              placeholder="How can we help?"
            />
          </label>

          <button type="submit" className={styles.submit}>
            Send message
          </button>
        </form>
      )}

      <p className={styles.contactMeta}>
        Prefer email? Write to{" "}
        <a href="mailto:forum-support@evangadi.com">
          forum-support@evangadi.com
        </a>
        .
      </p>
    </InfoShell>
  );
}
