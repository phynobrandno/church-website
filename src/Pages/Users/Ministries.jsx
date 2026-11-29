import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Music2,
  HandHeart,
  Users,
  Baby,
  Heart,
  MessageCircle,
  Globe,
  BookOpen,
  ShieldCheck,
  UserRound,
  Church,
  X,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { supabase } from "../../supabaseClient";
import "./Ministries.css";

const iconMap = {
  music: Music2,
  music2: Music2,
  "hand-heart": HandHeart,
  "heart-handshake": HandHeart,
  users: Users,
  baby: Baby,
  heart: Heart,
  "message-circle": MessageCircle,
  globe: Globe,
  "book-open": BookOpen,
  "shield-check": ShieldCheck,
  church: Church,
};

const emptyLeader = {
  name: "",
  title: "",
  image: "",
  bio: "",
  responsibility: "",
};

function parseLeader(value) {
  if (!value) return { ...emptyLeader };

  let parsed = value;

  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return { ...emptyLeader };
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ...emptyLeader };
  }

  return {
    ...emptyLeader,
    name: parsed.name ?? "",
    title: parsed.title ?? "",
    image: parsed.image ?? "",
    bio: parsed.bio ?? "",
    responsibility: parsed.responsibility ?? "",
  };
}

function getMinistryIcon(iconName) {
  if (!iconName) return Church;

  return iconMap[String(iconName).toLowerCase()] || Church;
}

function getMediaUrl(ministry) {
  if (ministry.image) return ministry.image;

  if (ministry.media_path) {
    const { data } = supabase.storage
      .from("ministry-media")
      .getPublicUrl(ministry.media_path);

    return data?.publicUrl || "";
  }

  return "";
}

function getMediaType(ministry) {
  if (ministry.media_type) return ministry.media_type;

  const image = ministry.image || "";
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(image) ? "video" : "image";
}

function getLeaderLabel(leader, fallback) {
  return leader.title || fallback;
}

function hasLeaderInformation(leader) {
  return Boolean(
    leader.name ||
      leader.title ||
      leader.image ||
      leader.bio ||
      leader.responsibility
  );
}

export default function Ministries() {
  const [ministries, setMinistries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedMinistry, setSelectedMinistry] = useState(null);
  const [leadershipType, setLeadershipType] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  async function loadMinistries(showLoading = false) {
    if (showLoading) setRefreshing(true);

    try {
      const { data, error: fetchError } = await supabase
        .from("ministries")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("id", { ascending: true });

      if (fetchError) throw fetchError;

      setMinistries(data || []);
      setError("");

      // Keep an open ministry modal synchronized with the newest record.
      setSelectedMinistry((previous) => {
        if (!previous) return null;

        return (
          (data || []).find(
            (item) => String(item.id) === String(previous.id)
          ) || null
        );
      });
    } catch (err) {
      setError(err.message || "Could not load ministries.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function initialLoad() {
      const { data, error: fetchError } = await supabase
        .from("ministries")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("id", { ascending: true });

      if (!active) return;

      if (fetchError) {
        setError(fetchError.message);
      } else {
        setMinistries(data || []);
        setError("");
      }

      setLoading(false);
    }

    initialLoad();

    const channel = supabase
      .channel("public-ministries-updates")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "ministries",
        },
        async () => {
          if (!active) return;

          const { data, error: fetchError } = await supabase
            .from("ministries")
            .select("*")
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true });

          if (!active) return;

          if (fetchError) {
            setError(fetchError.message);
            return;
          }

          const records = data || [];
          setMinistries(records);
          setError("");

          setSelectedMinistry((previous) => {
            if (!previous) return null;

            return (
              records.find(
                (item) => String(item.id) === String(previous.id)
              ) || null
            );
          });
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const closeLeadership = () => {
    setLeadershipType(null);
    setSelectedMinistry(null);
  };

  useEffect(() => {
    if (!selectedMinistry && !leadershipType) return;

    const previousOverflow = document.body.style.overflow;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeLeadership();
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedMinistry, leadershipType]);

  const displayedLeaderMinistries = selectedMinistry
    ? [selectedMinistry]
    : ministries;

  function openMinistry(ministry) {
    setLeadershipType(null);
    setSelectedMinistry(ministry);
  }

  function openAllLeaders(type) {
    setSelectedMinistry(null);
    setLeadershipType(type);
  }

  return (
    <main className="ministries-page">
      <section className="ministries-hero">
        <div className="ministries-hero-overlay" />

        <div className="ministries-container ministries-hero-content">
          <span className="ministries-eyebrow">
            <span />
            GRACE LOVE INTERNATIONAL MINISTRIES
          </span>

          <h1>
            Different Gifts.
            <br />
            <em>One Mission.</em>
          </h1>

          <p>
            At Grace Love International Ministries, we believe everyone
            has a place to serve. Our ministries help you grow in faith,
            build meaningful relationships, and make a difference in
            God's kingdom.
          </p>

          <a href="#find-your-place" className="ministries-hero-button">
            Explore Ministries
            <ArrowUpRight size={18} />
          </a>
        </div>
      </section>

      <section className="ministries-leadership">
        <div className="ministries-container">
          <div className="ministries-section-heading">
            <span className="ministries-eyebrow centered">
              <span />
              GROWING TOGETHER
              <span />
            </span>

            <h2>Guided by Purpose. United in Service.</h2>

            <p>
              Get to know the people who encourage our ministry members,
              provide guidance, and help each team fulfil its purpose.
            </p>
          </div>

          <div className="ministries-leadership-grid">
            <button
              type="button"
              className="ministries-leadership-card"
              onClick={() => openAllLeaders("mentors")}
            >
              <div className="ministries-leadership-icon">
                <UserRound size={25} />
              </div>

              <h3>Ministry Mentors</h3>

              <p>
                Encourage members, nurture their gifts, and support
                spiritual growth and personal development.
              </p>

              <span className="leadership-card-link">
                Meet Our Mentors <ArrowUpRight size={16} />
              </span>
            </button>

            <button
              type="button"
              className="ministries-leadership-card"
              onClick={() => openAllLeaders("overseers")}
            >
              <div className="ministries-leadership-icon">
                <ShieldCheck size={25} />
              </div>

              <h3>Ministry Overseers</h3>

              <p>
                Provide leadership direction, coordinate activities,
                and support the ministry's goals and responsibilities.
              </p>

              <span className="leadership-card-link">
                Meet Our Overseers <ArrowUpRight size={16} />
              </span>
            </button>
          </div>
        </div>
      </section>

      <section
        className="ministries-discover"
        id="find-your-place"
      >
        <div className="ministries-container">
          <div className="ministries-section-heading">
            <span className="ministries-eyebrow centered">
              <span />
              OUR MINISTRIES
              <span />
            </span>

            <h2>Find Your Place</h2>

            <p>
              Discover your gifts, connect with others, and find
              meaningful ways to serve. Select a ministry to meet
              its mentor and overseer.
            </p>
          </div>

          {loading && (
            <div className="ministries-status">
              <LoaderCircle className="ministries-spinner" size={32} />
              <p>Loading ministries...</p>
            </div>
          )}

          {!loading && error && (
            <div className="ministries-status ministries-error">
              <AlertCircle size={30} />
              <h3>Unable to load ministries</h3>
              <p>{error}</p>

              <button
                type="button"
                className="ministries-hero-button"
                onClick={() => loadMinistries(true)}
                disabled={refreshing}
              >
                <RefreshCw size={16} />
                {refreshing ? "Loading..." : "Try Again"}
              </button>
            </div>
          )}

          {!loading && !error && ministries.length === 0 && (
            <div className="ministries-status">
              <Church size={36} />
              <h3>No Ministries Yet</h3>
              <p>
                Ministry information will appear here when it is
                available in our database.
              </p>
            </div>
          )}

          {!loading && !error && ministries.length > 0 && (
            <div className="ministries-grid">
              {ministries.map((ministry) => {
                const MinistryIcon = getMinistryIcon(ministry.icon);
                const mediaUrl = getMediaUrl(ministry);
                const mediaType = getMediaType(ministry);

                return (
                  <article
                    className="ministry-card ministry-card-interactive"
                    key={ministry.id}
                    style={{
                      "--ministry-accent": ministry.color || "#c6a75e",
                    }}
                  >
                    <button
                      type="button"
                      className="ministry-card-open"
                      onClick={() => openMinistry(ministry)}
                      aria-label={`View ${ministry.title} leadership`}
                    >
                      <div className="ministry-card-image">
                        {mediaUrl ? (
                          mediaType === "video" ? (
                            <video
                              src={mediaUrl}
                              className="ministry-card-media"
                              muted
                              playsInline
                              preload="metadata"
                              aria-label={`${ministry.title} video`}
                            />
                          ) : (
                            <img
                              className="ministry-card-media"
                              src={mediaUrl}
                              alt={ministry.title}
                              loading="lazy"
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          )
                        ) : (
                          <div className="ministry-card-image-placeholder">
                            <MinistryIcon size={44} />
                          </div>
                        )}

                        <span className="ministry-card-category">
                          {ministry.category || "MINISTRY"}
                        </span>

                        <div
                          className={`ministry-card-icon ${
                            ["#c6a75e", "#d5bb70", "gold"].includes(
                              String(ministry.color || "").toLowerCase()
                            )
                              ? "gold"
                              : "green"
                          }`}
                        >
                          <MinistryIcon size={23} strokeWidth={1.8} />
                        </div>
                      </div>

                      <div className="ministry-card-content">
                        <h3>{ministry.title}</h3>

                        <p>
                          {ministry.description ||
                            "Discover opportunities to connect, grow, and serve."}
                        </p>

                        <span className="ministry-card-discover">
                          Meet the Leadership
                          <ArrowUpRight size={17} />
                        </span>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="ministries-cta">
        <div className="ministries-cta-overlay" />

        <div className="ministries-container ministries-cta-content">
          <div className="ministries-cta-text">
            <span className="ministries-eyebrow">
              <span />
              YOUR NEXT STEP
            </span>

            <h2>You Belong Here</h2>

            <p>
              God has a purpose for your life, and we would love to
              walk alongside you. Find the ministry that fits your
              heart and become part of what God is doing at Grace
              Love International Ministries.
            </p>
          </div>

          <Link to="/visit" className="ministries-cta-button">
            Plan Your Visit
            <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      {(leadershipType || selectedMinistry) && (
        <div
          className="leadership-details-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeLeadership();
            }
          }}
        >
          <section
            className="leadership-details-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="leadership-details-title"
          >
            <button
              type="button"
              className="leadership-details-close"
              onClick={closeLeadership}
              aria-label="Close leadership details"
            >
              <X size={23} />
            </button>

            <span className="ministries-eyebrow centered">
              <span />
              GRACE LOVE INTERNATIONAL MINISTRIES
              <span />
            </span>

            <h2 id="leadership-details-title">
              {selectedMinistry
                ? `${selectedMinistry.title} Leadership`
                : leadershipType === "mentors"
                  ? "Meet Our Ministry Mentors"
                  : "Meet Our Ministry Overseers"}
            </h2>

            <p className="leadership-details-intro">
              {selectedMinistry
                ? `Meet the mentor and overseer supporting ${selectedMinistry.title}.`
                : leadershipType === "mentors"
                  ? "Meet the mentors who encourage members, nurture their gifts, and support spiritual growth across our ministries."
                  : "Meet the overseers who provide leadership, direction, and coordination across our ministries."}
            </p>

            <div className="leadership-people-grid">
              {displayedLeaderMinistries.flatMap((ministry) => {
                const mentor = parseLeader(ministry.mentor);
                const overseer = parseLeader(ministry.overseer);

                const leaders = selectedMinistry
                  ? [
                      { ...mentor, kind: "mentor" },
                      { ...overseer, kind: "overseer" },
                    ]
                  : [
                      {
                        ...(leadershipType === "mentors"
                          ? mentor
                          : overseer),
                        kind:
                          leadershipType === "mentors"
                            ? "mentor"
                            : "overseer",
                      },
                    ];

                return leaders
                  .filter(hasLeaderInformation)
                  .map((leader) => (
                    <article
                      className="leadership-person-card"
                      key={`${ministry.id}-${leader.kind}`}
                    >
                      {leader.image ? (
                        <img
                          src={leader.image}
                          alt={leader.name || "Ministry leader"}
                          loading="lazy"
                        />
                      ) : (
                        <div className="leadership-person-placeholder">
                          <UserRound size={42} />
                        </div>
                      )}

                      <div className="leadership-person-content">
                        <span className="leadership-person-category">
                          {ministry.category || "Ministry"}
                        </span>

                        <h3>{leader.name || "Ministry Leader"}</h3>

                        <span className="leadership-person-role">
                          {getLeaderLabel(
                            leader,
                            leader.kind === "mentor" ? "Mentor" : "Overseer"
                          )}
                        </span>

                        {leader.bio && <p>{leader.bio}</p>}

                        {leader.responsibility && (
                          <div className="leadership-person-responsibility">
                            <strong>
                              {leader.kind === "mentor"
                                ? "Mentorship & Support"
                                : "Leadership & Oversight"}
                            </strong>

                            <p>{leader.responsibility}</p>
                          </div>
                        )}
                      </div>
                    </article>
                  ));
              })}
            </div>

            {displayedLeaderMinistries.every((ministry) => {
              const mentor = parseLeader(ministry.mentor);
              const overseer = parseLeader(ministry.overseer);

              if (selectedMinistry) {
                return (
                  !hasLeaderInformation(mentor) &&
                  !hasLeaderInformation(overseer)
                );
              }

              const leader =
                leadershipType === "mentors" ? mentor : overseer;

              return !hasLeaderInformation(leader);
            }) && (
              <p className="leadership-no-data">
                Leadership information has not been added yet.
              </p>
            )}

            <div className="leadership-details-footer">
              <p>
                Interested in serving with one of our ministries?
              </p>

              <Link
                to="/visit"
                className="leadership-details-visit"
                onClick={closeLeadership}
              >
                Plan Your Visit
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
