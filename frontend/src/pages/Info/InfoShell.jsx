import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import styles from "./Info.module.css";

const NAV_LINKS = [
  { to: "/about", label: "About" },
  { to: "/privacy", label: "Privacy" },
  { to: "/terms", label: "Terms" },
  { to: "/contact", label: "Contact" },
];

/**
 * Shared chrome for public info pages (About / Privacy / Terms / Contact).
 */
export default function InfoShell({ children }) {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const backTo = isAuthenticated ? "/dashboard" : "/";

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to={backTo} className={styles.brand}>
            <span className={styles.brandMark} aria-hidden>
              <MessageSquare size={16} strokeWidth={2.4} />
            </span>
            Evangadi Forum
          </Link>

          <nav className={styles.nav} aria-label="Site information">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`${styles.navLink} ${
                  location.pathname === item.to ? styles.navLinkActive : ""
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <Link to={backTo} className={styles.backLink}>
            <ArrowLeft size={16} aria-hidden />
            {isAuthenticated ? "Back to forum" : "Back to home"}
          </Link>
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Evangadi Forum. For educational use.
      </footer>
    </div>
  );
}
