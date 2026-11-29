
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Search,
  Play,
  BookOpen,
  CalendarDays,
  Clock3,
  UserRound,
  X,
  Church,
  Heart,
  Headphones,
  RefreshCw,
  AlertCircle,
  Pause,
  Volume2,
} from "lucide-react";
import { supabase } from "../../supabaseClient";
import "./Sermons.css";

const categories = [
  "All Sermons",
  "Faith",
  "Prayer",
  "Hope",
  "Discipleship",
  "Grace",
  "Worship",
  "Salvation",
  "Other",
];

function mapSermon(row) {
  return {
    ...row,
    title: row.title || "Untitled Sermon",
    videoUrl: row.video_url ?? row.videoUrl ?? "",
    featured:
      row.featured === true ||
      row.featured === "true" ||
      row.featured === 1,
    image: row.image ?? "",
    duration: row.duration ?? "",
    description: row.description ?? "",
    scripture: row.scripture ?? "",
    speaker: row.speaker ?? "",
    category: row.category ?? "Faith",
  };
}

function formatDate(date) {
  if (!date) return "Date not available";

  const parsedDate = new Date(`${date}T12:00:00`);

  if (Number.isNaN(parsedDate.getTime())) return String(date);

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isDirectVideoFile(url = "") {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);
}

export default function Sermons() {
  const [sermons, setSermons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Sermons");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSermon, setSelectedSermon] = useState(null);
  const [videoError, setVideoError] = useState("");

  const loadSermons = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("sermons")
        .select("*")
        .order("date", { ascending: false });

      if (fetchError) throw fetchError;

      setSermons((data ?? []).map(mapSermon));
    } catch (err) {
      console.error("Error loading sermons:", err);
      setError(err.message || "Unable to load sermons.");
      setSermons([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSermons();
  }, [loadSermons]);

  const featuredSermon = useMemo(
    () => sermons.find((sermon) => sermon.featured) || sermons[0] || null,
    [sermons]
  );

  const filteredSermons = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return sermons.filter((sermon) => {
      const matchesCategory =
        activeCategory === "All Sermons" ||
        sermon.category.toLowerCase() === activeCategory.toLowerCase();

      const searchableText = [
        sermon.title,
        sermon.speaker,
        sermon.category,
        sermon.scripture,
        sermon.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesCategory && (!query || searchableText.includes(query));
    });
  }, [sermons, activeCategory, searchTerm]);

  useEffect(() => {
    if (!selectedSermon) return;

    const updatedSermon = sermons.find(
      (sermon) => sermon.id === selectedSermon.id
    );

    if (updatedSermon && updatedSermon !== selectedSermon) {
      setSelectedSermon(updatedSermon);
    } else if (!updatedSermon) {
      setSelectedSermon(null);
    }
  }, [sermons, selectedSermon]);

  useEffect(() => {
    if (!selectedSermon) return undefined;

    function handleEscape(event) {
      if (event.key === "Escape") {
        setSelectedSermon(null);
        setVideoError("");
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [selectedSermon]);

  function openSermon(sermon) {
    setVideoError("");
    setSelectedSermon(sermon);
  }

  function closeSermon() {
    setSelectedSermon(null);
    setVideoError("");
  }

  function clearFilters() {
    setSearchTerm("");
    setActiveCategory("All Sermons");
  }

  function renderVideoPlayer(sermon) {
    if (!sermon.videoUrl) {
      return (
        <div className="sermons-video-unavailable">
          <Play size={34} />
          <p>The recording for this message has not been added yet.</p>
        </div>
      );
    }

    if (isDirectVideoFile(sermon.videoUrl)) {
      return (
        <video
          className="sermons-inline-video"
          controls
          playsInline
          preload="metadata"
          poster={sermon.image || undefined}
          onError={() =>
            setVideoError(
              "This video could not be played. Check that the uploaded file is accessible."
            )
          }
        >
          <source src={sermon.videoUrl} />
          Your browser does not support HTML video.
        </video>
      );
    }

    return (
      <div className="sermons-video-unavailable">
        <Play size={34} />
        <p>
          This link is not a direct video file. To play it here, use an
          uploaded MP4/WebM file or add support for its video provider.
        </p>
        <a
          className="sermons-video-external-link"
          href={sermon.videoUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open video link <ArrowUpRight size={15} />
        </a>
      </div>
    );
  }

  return (
    <main className="sermons-page">
      <section className="sermons-hero">
        <div className="sermons-hero-overlay" />

        <div className="sermons-container sermons-hero-content">
          <span className="sermons-eyebrow">
            <span className="sermons-eyebrow-line" />
            WORDS THAT INSPIRE. TRUTH THAT TRANSFORMS.
          </span>

          <h1>
            Grow in Faith.
            <br />
            <em>Live His Word.</em>
          </h1>

          <p>
            Find biblical teaching and encouragement to strengthen your faith
            and help you walk closer with God every day.
          </p>

          <a href="#sermon-library" className="sermons-primary-button">
            Explore Sermons <ArrowUpRight size={17} />
          </a>
        </div>

        <div className="sermons-hero-caption">
          <Church size={16} />
          <span>GRACE LOVE INTERNATIONAL MINISTRIES</span>
        </div>
      </section>

      <section className="sermons-featured-section">
        <div className="sermons-container">
          <div className="sermons-section-heading">
            <div>
              <span className="sermons-kicker">LISTEN & GROW</span>
              <h2>A message for your journey.</h2>
            </div>
            <p>
              Biblical truth for everyday life, from our church to your home.
            </p>
          </div>

          {loading ? (
            <div className="sermons-loading">
              <RefreshCw size={25} className="sermons-loading-icon" />
              <p>Loading featured message...</p>
            </div>
          ) : featuredSermon ? (
            <article className="sermons-featured-card">
              <div className="sermons-featured-image">
                {featuredSermon.image ? (
                  <img
                    src={featuredSermon.image}
                    alt={featuredSermon.title}
                  />
                ) : (
                  <div className="sermons-image-placeholder">
                    <BookOpen size={45} />
                  </div>
                )}

                <span className="sermons-featured-label">
                  {featuredSermon.featured
                    ? "FEATURED MESSAGE"
                    : "LATEST MESSAGE"}
                </span>

                <button
                  type="button"
                  className="sermons-play-button"
                  onClick={() => openSermon(featuredSermon)}
                  aria-label={`Play ${featuredSermon.title}`}
                >
                  <Play size={22} fill="currentColor" />
                </button>
              </div>

              <div className="sermons-featured-content">
                <span className="sermons-category-label">
                  {featuredSermon.category}
                </span>

                <h3>{featuredSermon.title}</h3>
                <p>{featuredSermon.description}</p>

                <div className="sermons-meta">
                  <span>
                    <UserRound size={15} />
                    {featuredSermon.speaker || "Speaker not specified"}
                  </span>
                  <span>
                    <CalendarDays size={15} />
                    {formatDate(featuredSermon.date)}
                  </span>
                  <span>
                    <Clock3 size={15} />
                    {featuredSermon.duration || "Duration not set"}
                  </span>
                </div>

                <button
                  type="button"
                  className="sermons-text-link"
                  onClick={() => openSermon(featuredSermon)}
                >
                  Watch Sermon <Play size={16} />
                </button>
              </div>
            </article>
          ) : (
            <div className="sermons-empty-state">
              <BookOpen size={30} />
              <h3>No sermons available yet</h3>
              <p>
                Your sermons will appear here after they are saved and
                accessible from the public database.
              </p>
              <button type="button" onClick={loadSermons}>
                <RefreshCw size={16} /> Refresh Sermons
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="sermons-library-section" id="sermon-library">
        <div className="sermons-container">
          <div className="sermons-section-heading sermons-library-heading">
            <div>
              <span className="sermons-kicker">THE SERMON LIBRARY</span>
              <h2>Explore the messages.</h2>
            </div>
            <p>Search by topic, scripture, or message title.</p>
          </div>

          <div className="sermons-library-controls">
            <div
              className="sermons-category-tabs"
              aria-label="Filter sermons by category"
            >
              {categories.map((category) => (
                <button
                  type="button"
                  key={category}
                  className={activeCategory === category ? "active" : ""}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>

            <label className="sermons-search">
              <Search size={18} />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search sermons..."
                aria-label="Search sermons"
              />
            </label>
          </div>

          <div className="sermons-results-line">
            <span>
              {filteredSermons.length}{" "}
              {filteredSermons.length === 1 ? "message" : "messages"}
            </span>
            <span>Faith for every season</span>
          </div>

          {loading ? (
            <div className="sermons-loading">
              <RefreshCw size={25} className="sermons-loading-icon" />
              <p>Loading sermon library...</p>
            </div>
          ) : error ? (
            <div className="sermons-empty-state">
              <AlertCircle size={30} />
              <h3>Unable to load sermons</h3>
              <p>{error}</p>
              <button type="button" onClick={loadSermons}>
                <RefreshCw size={16} /> Try Again
              </button>
            </div>
          ) : filteredSermons.length > 0 ? (
            <div className="sermons-grid">
              {filteredSermons.map((sermon) => (
                <article className="sermons-card" key={sermon.id}>
                  <button
                    type="button"
                    className="sermons-card-image"
                    onClick={() => openSermon(sermon)}
                    aria-label={`Play ${sermon.title}`}
                  >
                    {sermon.image ? (
                      <img src={sermon.image} alt={sermon.title} loading="lazy" />
                    ) : (
                      <div className="sermons-image-placeholder">
                        <BookOpen size={35} />
                      </div>
                    )}

                    <span className="sermons-card-play">
                      <Play size={17} fill="currentColor" />
                    </span>

                    <span className="sermons-card-category">
                      {sermon.category}
                    </span>
                  </button>

                  <div className="sermons-card-content">
                    <div className="sermons-card-date">
                      <CalendarDays size={14} />
                      {formatDate(sermon.date)}
                    </div>

                    <h3>{sermon.title}</h3>
                    <p>
                      {sermon.description ||
                        "A message to encourage you in faith."}
                    </p>

                    <div className="sermons-card-scripture">
                      <BookOpen size={15} />
                      {sermon.scripture || "Scripture not specified"}
                    </div>

                    <div className="sermons-card-footer">
                      <span>
                        <Clock3 size={14} />
                        {sermon.duration || "Duration not set"}
                      </span>

                      <button
                        type="button"
                        onClick={() => openSermon(sermon)}
                      >
                        Watch Message <Play size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="sermons-empty-state">
              <Search size={28} />
              <h3>
                {sermons.length === 0
                  ? "No sermons returned from the database"
                  : "No sermons match your search"}
              </h3>
              <p>
                {sermons.length === 0
                  ? "Check the Supabase project and public read permissions."
                  : "Try another search term or choose a different category."}
              </p>
              <button
                type="button"
                onClick={sermons.length === 0 ? loadSermons : clearFilters}
              >
                {sermons.length === 0 ? "Refresh Sermons" : "Clear filters"}
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="sermons-scripture-section">
        <div className="sermons-container sermons-scripture-content">
          <div className="sermons-scripture-icon">
            <Heart size={23} />
          </div>

          <span className="sermons-kicker">CARRY THE WORD WITH YOU</span>

          <blockquote>
            “Your word is a lamp to my feet and a light to my path.”
          </blockquote>

          <span className="sermons-scripture-reference">PSALM 119:105</span>

          <p>Let God's truth guide you through every season of life.</p>

          <Link to="/visit" className="sermons-outline-button">
            Worship With Us <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>

      <section className="sermons-bottom-cta">
        <div className="sermons-container sermons-bottom-cta-inner">
          <div className="sermons-cta-icon">
            <Headphones size={23} />
          </div>

          <div>
            <h2>Keep growing in the Word.</h2>
            <p>
              Join us in worship and discover a community growing together in
              Christ.
            </p>
          </div>

          <Link to="/visit" className="sermons-primary-button">
            Plan Your Visit <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>

      {selectedSermon && (
        <div
          className="sermons-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeSermon();
          }}
        >
          <section
            className="sermons-modal sermons-video-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sermons-modal-title"
          >
            <button
              type="button"
              className="sermons-modal-close"
              onClick={closeSermon}
              aria-label="Close sermon player"
            >
              <X size={21} />
            </button>

            <div className="sermons-modal-player">
              {renderVideoPlayer(selectedSermon)}
            </div>

            <div className="sermons-modal-content">
              <span className="sermons-category-label">
                {selectedSermon.category}
              </span>

              <h2 id="sermons-modal-title">{selectedSermon.title}</h2>

              <div className="sermons-meta">
                <span>
                  <UserRound size={15} />
                  {selectedSermon.speaker || "Speaker not specified"}
                </span>
                <span>
                  <CalendarDays size={15} />
                  {formatDate(selectedSermon.date)}
                </span>
                <span>
                  <Clock3 size={15} />
                  {selectedSermon.duration || "Duration not set"}
                </span>
              </div>

              {selectedSermon.description && <p>{selectedSermon.description}</p>}

              {selectedSermon.scripture && (
                <div className="sermons-modal-scripture">
                  <BookOpen size={18} />
                  <div>
                    <strong>Scripture</strong>
                    <span>{selectedSermon.scripture}</span>
                  </div>
                </div>
              )}

              {videoError && (
                <p className="sermons-video-error" role="alert">
                  {videoError}
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
