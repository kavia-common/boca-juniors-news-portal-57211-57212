import React, { useEffect, useMemo, useState } from "react";
import "./styles.css";

/**
 * A small helper to safely read env vars in CRA.
 * Falls back to empty string when not set.
 */
function env(name) {
  return process.env[name] || "";
}

/**
 * Normalize string for case-insensitive includes checks.
 */
function norm(s) {
  return (s || "").toString().trim().toLowerCase();
}

/**
 * Derive a category label for an article.
 * The backend shape is unknown, so we try common fields.
 */
function getArticleCategory(article) {
  return (
    article?.category ||
    article?.section ||
    article?.topic ||
    article?.tag ||
    article?.sourceCategory ||
    "Uncategorized"
  );
}

/**
 * Derive a searchable text blob for an article.
 */
function getArticleSearchText(article) {
  const parts = [
    article?.title,
    article?.headline,
    article?.summary,
    article?.description,
    article?.content,
    article?.author,
    article?.source,
    getArticleCategory(article)
  ];
  return norm(parts.filter(Boolean).join(" "));
}

/**
 * Attempt to fetch articles from a backend endpoint.
 * Since the backend API isn't provided in this task, we:
 * - Try a few conventional endpoints
 * - Fall back to demo data if all fail
 */
async function fetchArticles(apiBase) {
  const candidates = [
    "/api/articles",
    "/articles",
    "/api/news",
    "/news",
    "/api/v1/articles",
    "/api/v1/news"
  ];

  const errors = [];

  for (const path of candidates) {
    try {
      const res = await fetch(`${apiBase}${path}`, {
        headers: { Accept: "application/json" }
      });
      if (!res.ok) {
        errors.push(`${path}: HTTP ${res.status}`);
        continue;
      }
      const data = await res.json();

      // Accept either an array or an object wrapping an array.
      const articles =
        Array.isArray(data) ? data : Array.isArray(data?.articles) ? data.articles : null;

      if (Array.isArray(articles)) return articles;

      errors.push(`${path}: unexpected JSON shape`);
    } catch (e) {
      errors.push(`${path}: ${e?.message || String(e)}`);
    }
  }

  // Fall back to local demo data
  // (keeps UI working in environments where backend isn't available yet)
  // eslint-disable-next-line no-console
  console.warn("Failed to fetch articles; using demo data. Details:", errors);

  return [
    {
      id: "demo-1",
      title: "Boca Juniors: Training session highlights",
      summary: "Key takeaways from today's training ahead of the weekend fixture.",
      category: "Team",
      publishedAt: new Date().toISOString()
    },
    {
      id: "demo-2",
      title: "Match Preview: Boca Juniors vs. Rivals",
      summary: "Injuries, expected lineup, and what to watch for.",
      category: "Matches",
      publishedAt: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: "demo-3",
      title: "Club News: Youth academy prospects to watch",
      summary: "A closer look at the next generation of talent.",
      category: "Club",
      publishedAt: new Date(Date.now() - 2 * 86400000).toISOString()
    }
  ];
}

/**
 * Simple modal component for viewing full article details.
 */
function ArticleModal({ article, onClose }) {
  if (!article) return null;

  const category = getArticleCategory(article);
  const title = article?.title || article?.headline || "Untitled";
  const summary = article?.summary || article?.description || "";
  const content = article?.content || "";
  const publishedAt = article?.publishedAt || article?.date || article?.createdAt || "";

  return (
    <div className="modalOverlay" role="dialog" aria-modal="true" aria-label="Article details">
      <div className="modal">
        <div className="modalHeader">
          <div className="modalTitleWrap">
            <div className="badge">{category}</div>
            <h2 className="modalTitle">{title}</h2>
            {publishedAt ? <div className="modalMeta">{new Date(publishedAt).toLocaleString()}</div> : null}
          </div>
          <button className="iconButton" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {summary ? <p className="modalSummary">{summary}</p> : null}
        {content ? <div className="modalBody">{content}</div> : null}

        {!summary && !content ? (
          <div className="modalBody muted">
            No additional details available for this article.
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function App() {
  const apiBase = env("REACT_APP_API_BASE") || env("REACT_APP_BACKEND_URL");

  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [activeArticle, setActiveArticle] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const data = await fetchArticles(apiBase);
        if (!cancelled) setArticles(data);
      } catch (e) {
        if (!cancelled) setLoadError(e?.message || "Failed to load articles.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [apiBase]);

  const categories = useMemo(() => {
    const set = new Set();
    for (const a of articles) set.add(getArticleCategory(a));
    return ["All", ...Array.from(set).sort((x, y) => x.localeCompare(y))];
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const q = norm(query);
    const cat = selectedCategory;

    return articles.filter((a) => {
      const matchesCategory = cat === "All" ? true : getArticleCategory(a) === cat;
      const matchesQuery = q ? getArticleSearchText(a).includes(q) : true;
      return matchesCategory && matchesQuery;
    });
  }, [articles, query, selectedCategory]);

  return (
    <div className="page">
      <header className="header">
        <div className="brand">
          <div className="crest" aria-hidden="true">
            CABJ
          </div>
          <div className="brandText">
            <div className="title">Boca Juniors News</div>
            <div className="subtitle">Latest updates, matches, and club news</div>
          </div>
        </div>
      </header>

      <main className="content">
        <section className="controls" aria-label="Search and filters">
          <div className="controlGroup">
            <label className="label" htmlFor="search">
              Search
            </label>
            <input
              id="search"
              className="input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles…"
              aria-label="Search articles"
            />
          </div>

          <div className="controlGroup">
            <label className="label" htmlFor="category">
              Category
            </label>
            <select
              id="category"
              className="select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
            >
              {categories.map((c) => (
                <option value={c} key={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="controlMeta" aria-live="polite">
            {loading ? "Loading…" : `${filteredArticles.length} result(s)`}
          </div>
        </section>

        {loadError ? <div className="error">Error: {loadError}</div> : null}

        <section className="grid" aria-label="News feed">
          {loading ? (
            <div className="skeletonGrid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="card skeleton" />
              ))}
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="empty">
              <div className="emptyTitle">No articles match your filters.</div>
              <div className="emptyHint">Try a different search term or switch category.</div>
              <button
                className="button"
                onClick={() => {
                  setQuery("");
                  setSelectedCategory("All");
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredArticles.map((a, idx) => {
              const id = a?.id || a?._id || `${idx}`;
              const category = getArticleCategory(a);
              const title = a?.title || a?.headline || "Untitled";
              const summary = a?.summary || a?.description || "";
              const publishedAt = a?.publishedAt || a?.date || a?.createdAt || "";

              return (
                <article key={id} className="card">
                  <div className="cardTop">
                    <div className="badge">{category}</div>
                    {publishedAt ? (
                      <div className="meta">{new Date(publishedAt).toLocaleDateString()}</div>
                    ) : (
                      <div className="meta">—</div>
                    )}
                  </div>

                  <h3 className="cardTitle">{title}</h3>
                  <p className="cardSummary">{summary || "No summary available."}</p>

                  <div className="cardActions">
                    <button className="button" onClick={() => setActiveArticle(a)}>
                      View details
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </main>

      <ArticleModal article={activeArticle} onClose={() => setActiveArticle(null)} />
    </div>
  );
}
