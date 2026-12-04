import { Link, useLocation } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import styles from "./Breadcrumbs.module.css";

export default function Breadcrumbs() {
  const location = useLocation();
  const pathname = location.pathname;

  let crumbs = [];

  if (pathname === "/dashboard") {
    crumbs = [{ label: "Home" }];
  } else if (pathname === "/my-questions") {
    crumbs = [{ label: "Home", path: "/dashboard" }, { label: "Your Topics" }];
  } else if (pathname === "/questions/ask") {
    crumbs = [
      { label: "Your Topics", path: "/my-questions" },
      { label: "My Question", path: "/my-questions" },
      { label: "Ask Question" },
    ];
  } else if (pathname.startsWith("/question/")) {
    const from = location.state?.from;

    if (from === "/my-questions") {
      crumbs = [
        { label: "Your Topics", path: "/my-questions" },
        { label: "Question Details" },
      ];
    } else {
      crumbs = [
        { label: "Home", path: "/dashboard" },
        { label: "Question Details" },
      ];
    }
  } else if (pathname === "/rag-documents") {
    crumbs = [{ label: "Knowledge Base" }];
  } else {
    return null;
  }

  return (
    <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
      {crumbs.map((item, index) => {
        const isLast = index === crumbs.length - 1;

        return (
          <div className={styles.item} key={index}>
            {index > 0 && (
              <ChevronRight size={16} className={styles.separator} />
            )}

            {item.path && !isLast ? (
              <Link to={item.path} className={styles.link}>
                {item.label}
              </Link>
            ) : (
              <span className={styles.active}>{item.label}</span>
            )}
          </div>
        );
      })}
    </nav>
  );
}
