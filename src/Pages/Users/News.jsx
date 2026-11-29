
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Search,
  Newspaper,
  X,
  Heart,
} from "lucide-react";
import { supabase } from "../../supabaseClient";
import "./News.css";

const CATEGORIES = [
  "All News",
  "Church News",
  "Events",
  "Community",
  "Faith & Inspiration",
];

function formatDate(value) {
  if (!value) return "";

  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function mapArticle(row) {
  let content = row.content;

  if (typeof content === "string") {
    try {
      content = JSON.parse(content);
    } catch {
      content = [content];
    }
  }

  if (!Array.isArray(content)) {
    content = [];
  }

  return {
    ...row,
    id: row.id,
    title: row.title || "Untitled article",
    category: row.category || "Church News",
    excerpt: row.excerpt || "",
    author: row.author || "Church Communications Team",
    date: formatDate(row.date),
    readTime: row.read_time || "3 min read",
    image: row.image || "",
    featured: Boolean(row.featured),
    content,
  };
}

export default function News() {
  const [articles, setArticles] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All News");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadArticles = useCallback(async () => {
    setError("");

    const { data, error: fetchError } = await supabase
      .from("news_articles")
      .select("*")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
      setArticles([]);
      setLoading(false);
      return;
    }

    const mappedArticles = (data || []).map(mapArticle);

    setArticles(mappedArticles);

    // Keep the open article synchronized if it was edited or deleted.
    setSelectedArticle((current) => {
      if (!current) return null;

      return (
        mappedArticles.find((article) => article.id === current.id) || null
      );
    });

    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;

    async function initialLoad() {
      setLoading(true);

      const { data, error: fetchError } = await supabase
        .from("news_articles")
        .select("*")
        .order("date", { ascending: false })
        .order("created_at", { ascending: false });

      if (!active) return;

      if (fetchError) {
        setError(fetchError.message);
        setArticles([]);
      } else {
        setError("");
        setArticles((data || []).map(mapArticle));
      }

      setLoading(false);
    }

    initialLoad();

    const channel = supabase
      .channel("public-news-articles")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "news_articles",
        },
        () => {
          if (active) {
            loadArticles();
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [loadArticles]);

  const featuredArticle = useMemo(
    () => articles.find((article) => article.featured) || articles[0] || null,
    [articles]
  );

  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return articles.filter((article) => {
      if (featuredArticle && article.id === featuredArticle.id) {
        return false;
      }

      const matchesCategory =
        activeCategory === "All News" ||
        article.category === activeCategory;

      const matchesSearch =
        !query ||
        article.title.toLowerCase().includes(query) ||
        article.excerpt.toLowerCase().includes(query) ||
        article.category.toLowerCase().includes(query) ||
        article.author.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [articles, activeCategory, searchQuery, featuredArticle]);

  const featuredMatches =
    featuredArticle &&
    (activeCategory === "All News" ||
      featuredArticle.category === activeCategory) &&
    (!searchQuery.trim() ||
      `${featuredArticle.title} ${featuredArticle.excerpt} ${featuredArticle.category} ${featuredArticle.author}`
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase()));

  function closeArticle() {
    setSelectedArticle(null);
  }

  return (
    <main className="news-page">
      {/* HERO */}
      <section className="news-hero">
        <div className="news-hero-overlay" />

        <div className="news-container news-hero-content">
          <span className="news-eyebrow">
            <span />
            GRACE LOVE INTERNATIONAL MINISTRIES
          </span>

          <h1>
            Stories of Faith.
            <br />
            <em>News of Hope.</em>
          </h1>

          <p>
            Stay connected with our church family. Discover ministry
            updates, upcoming events, inspiring messages, and stories
            of God's love at work in our community.
          </p>

          <a href="#latest-news" className="news-hero-button">
            Explore Latest News
            <ArrowRight size={18} />
          </a>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="news-intro">
        <div className="news-container news-intro-inner">
          <div className="news-intro-icon">
            <Newspaper size={25} />
          </div>

          <div>
            <span className="news-small-label">STAY CONNECTED</span>
            <h2>What's Happening in Our Church</h2>
            <p>
              Find updates, encouragement, and stories from the
              Grace Love International Ministries community.
            </p>
          </div>
        </div>
      </section>

      {/* FEATURED STORY */}
      {!loading && featuredMatches && (
        <section className="news-featured-section">
          <div className="news-container">
            <div className="news-section-heading">
              <div>
                <span className="news-small-label">EDITOR'S PICK</span>
                <h2>Featured Story</h2>
              </div>

              <span className="news-featured-tag">
                <Heart size={14} />
                Faith in Action
              </span>
            </div>

            <article className="news-featured-card">
              <div className="news-featured-image">
                {featuredArticle.image && (
                  <img
                    src={featuredArticle.image}
                    alt={featuredArticle.title}
                  />
                )}
                <span className="news-image-label">
                  {featuredArticle.category}
                </span>
              </div>

              <div className="news-featured-content">
                <div className="news-meta">
                  <span>
                    <CalendarDays size={14} />
                    {featuredArticle.date}
                  </span>
                  <span>
                    <Clock3 size={14} />
                    {featuredArticle.readTime}
                  </span>
                </div>

                <h3>{featuredArticle.title}</h3>
                <p>{featuredArticle.excerpt}</p>

                <button
                  type="button"
                  className="news-read-button"
                  onClick={() => setSelectedArticle(featuredArticle)}
                >
                  Read Full Story
                  <ArrowUpRight size={17} />
                </button>
              </div>
            </article>
          </div>
        </section>
      )}

      {/* NEWS LIBRARY */}
      <section className="news-library" id="latest-news">
        <div className="news-container">
          <div className="news-section-heading news-library-heading">
            <div>
              <span className="news-small-label">THE LATEST</span>
              <h2>News &amp; Updates</h2>
              <p>
                Explore stories, announcements, and inspiration from
                our church community.
              </p>
            </div>

            <div className="news-search">
              <Search size={18} />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search news..."
                aria-label="Search news articles"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  <X size={17} />
                </button>
              )}
            </div>
          </div>

          {/* CATEGORY FILTERS */}
          <div className="news-filters" aria-label="Filter news by category">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                className={activeCategory === category ? "active" : ""}
                onClick={() => setActiveCategory(category)}
                aria-pressed={activeCategory === category}
              >
                {category}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="news-empty">
              <Newspaper size={36} />
              <h3>Loading news...</h3>
              <p>Please wait while we load the latest articles.</p>
            </div>
          ) : error ? (
            <div className="news-empty" role="alert">
              <Newspaper size={36} />
              <h3>Unable to load news</h3>
              <p>{error}</p>
              <button type="button" onClick={loadArticles}>
                Try Again
              </button>
            </div>
          ) : filteredArticles.length > 0 ? (
            <div className="news-grid">
              {filteredArticles.map((article) => (
                <article className="news-card" key={article.id}>
                  <div className="news-card-image">
                    {article.image && (
                      <img
                        src={article.image}
                        alt={article.title}
                        loading="lazy"
                      />
                    )}

                    <span className="news-card-category">
                      {article.category}
                    </span>
                  </div>

                  <div className="news-card-content">
                    <div className="news-meta">
                      <span>
                        <CalendarDays size={14} />
                        {article.date}
                      </span>
                      <span>
                        <Clock3 size={14} />
                        {article.readTime}
                      </span>
                    </div>

                    <h3>{article.title}</h3>
                    <p>{article.excerpt}</p>

                    <button
                      type="button"
                      className="news-card-link"
                      onClick={() => setSelectedArticle(article)}
                    >
                      Read Article
                      <ArrowUpRight size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="news-empty">
              <Newspaper size={36} />
              <h3>
                {articles.length === 0
                  ? "No news published yet"
                  : "No stories found"}
              </h3>
              <p>
                {articles.length === 0
                  ? "Published articles from the admin panel will appear here."
                  : "Try a different search or choose another news category."}
              </p>

              {articles.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("All News");
                  }}
                >
                  Show All News
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* CHURCH CTA */}
      <section className="news-cta">
        <div className="news-container news-cta-inner">
          <div className="news-cta-icon">
            <Heart size={25} />
          </div>

          <div className="news-cta-copy">
            <span className="news-small-label">BE PART OF OUR STORY</span>
            <h2>Stay Connected. Grow Together.</h2>
            <p>
              Join us for worship, fellowship, and opportunities to
              grow in God's Word.
            </p>
          </div>

          <Link to="/visit" className="news-cta-button">
            Plan Your Visit
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {/* ARTICLE MODAL */}
      {selectedArticle && (
        <div
          className="news-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeArticle();
          }}
        >
          <article
            className="news-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="news-modal-title"
          >
            <button
              type="button"
              className="news-modal-close"
              onClick={closeArticle}
              aria-label="Close article"
            >
              <X size={22} />
            </button>

            <div className="news-modal-image">
              {selectedArticle.image && (
                <img
                  src={selectedArticle.image}
                  alt={selectedArticle.title}
                />
              )}
            </div>

            <div className="news-modal-content">
              <span className="news-small-label">
                {selectedArticle.category}
              </span>

              <h2 id="news-modal-title">{selectedArticle.title}</h2>

              <div className="news-meta">
                <span>
                  <CalendarDays size={14} />
                  {selectedArticle.date}
                </span>
                <span>
                  <Clock3 size={14} />
                  {selectedArticle.readTime}
                </span>
              </div>

              <p className="news-modal-author">
                By {selectedArticle.author}
              </p>

              {selectedArticle.content.map((paragraph, index) => (
                <p className="news-article-paragraph" key={index}>
                  {paragraph}
                </p>
              ))}

              <div className="news-modal-footer">
                <span>
                  <Heart size={16} />
                  Grace Love International Ministries
                </span>

                <button
                  type="button"
                  onClick={closeArticle}
                  className="news-modal-done"
                >
                  Close Article
                </button>
              </div>
            </div>
          </article>
        </div>
      )}
    </main>
  );
}
