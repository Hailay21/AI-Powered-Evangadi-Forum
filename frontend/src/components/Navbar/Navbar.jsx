<<<<<<< HEAD
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, LogOut, Sparkles } from 'lucide-react';
import styles from './Navbar.module.css';
=======
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Search, LogOut, Sparkles } from "lucide-react";
import { getAvatarUrl } from "../../lib/utils";
import styles from "./Navbar.module.css";
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6

/**
 * Top bar: page title, debounced text search → `/dashboard?q=…`, optional AI semantic search.
 * Search state is driven by the URL on the dashboard so bookmarks and refresh keep context.
 */
export default function Navbar({ title, subtitle, user, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Initialize searchTerm from URL if we are already on the dashboard
  const [searchTerm, setSearchTerm] = useState(() => {
    const params = new URLSearchParams(location.search);
<<<<<<< HEAD
    return params.get('q') || params.get('semantic') || '';
=======
    return params.get("q") || params.get("semantic") || "";
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
  });

  // Keep input in sync with URL if it changes externally
  useEffect(() => {
<<<<<<< HEAD
    if (location.pathname === '/dashboard') {
      const params = new URLSearchParams(location.search);
      setSearchTerm(params.get('q') || params.get('semantic') || '');
    } else {
      setSearchTerm('');
=======
    if (location.pathname === "/dashboard") {
      const params = new URLSearchParams(location.search);
      setSearchTerm(params.get("q") || params.get("semantic") || "");
    } else {
      setSearchTerm("");
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
    }
  }, [location.search, location.pathname]);

  // Debounced keyword search: updates `?q=` on the dashboard (500ms quiet period).
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
<<<<<<< HEAD
      if (searchTerm.trim() !== '') {
        navigate(`/dashboard?q=${encodeURIComponent(searchTerm)}`);
      } else if (
        location.pathname === '/dashboard' &&
        !new URLSearchParams(location.search).get('semantic')
      ) {
        navigate('/dashboard');
=======
      if (searchTerm.trim() !== "") {
        navigate(`/dashboard?q=${encodeURIComponent(searchTerm)}`);
      } else if (
        location.pathname === "/dashboard" &&
        !new URLSearchParams(location.search).get("semantic")
      ) {
        navigate("/dashboard");
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, navigate, location.pathname]);

<<<<<<< HEAD
  const handleSemanticSearch = e => {
=======
  const handleSemanticSearch = (e) => {
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
    e.preventDefault();
    if (searchTerm.trim().length >= 3) {
      navigate(`/dashboard?semantic=${encodeURIComponent(searchTerm)}`);
    }
  };

<<<<<<< HEAD
  const handleSearchSubmit = e => {
=======
  const handleSearchSubmit = (e) => {
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/dashboard?q=${encodeURIComponent(searchTerm)}`);
    }
  };

  return (
    <header className={styles.navbar}>
      <div className={styles.navbar__titleBlock}>
        <h2 className={styles.navbar__pageTitle}>{title}</h2>
        {subtitle ? (
          <p className={styles.navbar__pageSubtitle}>{subtitle}</p>
        ) : null}
      </div>

      <form className={styles.navbar__search} onSubmit={handleSearchSubmit}>
<<<<<<< HEAD
        <div className={styles['navbar__search-icon']}>
          <Search size={16} />
        </div>
        <input
          id='search'
          type='text'
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder='Search questions by keyword…'
          className={styles['navbar__search-input']}
          aria-label='Search questions by keyword'
        />
        {searchTerm.length >= 3 && (
          <button
            type='button'
            onClick={handleSemanticSearch}
            className={styles['navbar__semantic-button']}
            title='Use AI Semantic Search'
          >
            <Sparkles size={14} />
            <span className={styles['navbar__semantic-text']}>AI Search</span>
=======
        <div className={styles["navbar__search-icon"]}>
          <Search size={16} />
        </div>
        <input
          id="search"
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search questions by keyword…"
          className={styles["navbar__search-input"]}
          aria-label="Search questions by keyword"
        />
        {/* fix: only show AI search button when searchTerm is length >= 5 */}
        {searchTerm.length >= 5 && (
          <button
            type="button"
            onClick={handleSemanticSearch}
            className={styles["navbar__semantic-button"]}
            title="Use AI Semantic Search"
          >
            <Sparkles size={14} />
            <span className={styles["navbar__semantic-text"]}>AI Search</span>
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
          </button>
        )}
      </form>

      <div className={styles.navbar__actions}>
        <div className={styles.navbar__user}>
<<<<<<< HEAD
          <span className={styles['navbar__user-name']}>
            {user ? `${user.firstName} ${user.lastName}` : 'Guest'}
          </span>
          <div className={styles['navbar__user-avatar']}>
            <img
              src={
                user?.avatar ||
                `https://ui-avatars.com/api/?name=${
                  user?.firstName || 'User'
                }+${user?.lastName || ''}&background=random`
              }
              alt='avatar'
              referrerPolicy='no-referrer'
=======
          <span className={styles["navbar__user-name"]}>
            {user ? `${user.firstName} ${user.lastName}` : "Guest"}
          </span>
          <div className={styles["navbar__user-avatar"]}>
            <img
              src={getAvatarUrl(user)}
              alt=""
              referrerPolicy="no-referrer"
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
            />
          </div>
        </div>
        {user && (
          <button
<<<<<<< HEAD
            type='button'
            className={styles.navbar__logout}
            onClick={onLogout}
            aria-label='Logout'
            title='Logout'
=======
            type="button"
            className={styles.navbar__logout}
            onClick={onLogout}
            aria-label="Logout"
            title="Logout"
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
          >
            <LogOut size={20} />
          </button>
        )}
      </div>
    </header>
  );
}
