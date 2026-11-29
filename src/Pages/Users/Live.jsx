
import { useCallback, useEffect, useState } from "react";
import {
  Radio,
  Play,
  CalendarDays,
  Clock3,
  Heart,
  MessageCircle,
  Send,
  Church,
  Users,
  Share2,
  ArrowUpRight,
  LockKeyhole,
  HeartHandshake,
  ThumbsUp,
  Video,
  ExternalLink,
} from "lucide-react";

import { supabase } from "../../supabaseClient";
import "./Live.css";

const MAX_MESSAGES = 50;

function getYouTubeId(value = "") {
  const input = value.trim();
  if (!input) return "";

  if (/^[\w-]{11}$/.test(input)) return input;

  try {
    const url = new URL(input);

    if (url.hostname === "youtu.be" || url.hostname.endsWith(".youtu.be")) {
      return url.pathname.split("/").filter(Boolean)[0] || "";
    }

    const videoId = url.searchParams.get("v");
    if (videoId) return videoId;

    const parts = url.pathname.split("/").filter(Boolean);
    const index = parts.findIndex((part) =>
      ["embed", "live", "shorts"].includes(part)
    );

    return index >= 0 ? parts[index + 1] || "" : "";
  } catch {
    return "";
  }
}

function getStreamDetails(sourceType, streamUrl) {
  const input = (streamUrl || "").trim();
  const source = (sourceType || "youtube").toLowerCase();

  if (!input) return { embedUrl: "", externalUrl: "", playable: false };

  let url;

  try {
    url = new URL(input);
  } catch {
    if (source === "youtube") {
      const id = getYouTubeId(input);

      return id
        ? {
            embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
            externalUrl: `https://www.youtube.com/watch?v=${id}`,
            playable: true,
          }
        : { embedUrl: "", externalUrl: "", playable: false };
    }

    return { embedUrl: "", externalUrl: "", playable: false };
  }

  if (!["https:", "http:"].includes(url.protocol)) {
    return { embedUrl: "", externalUrl: "", playable: false };
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (source === "youtube" || host === "youtube.com" || host === "youtu.be" || host.endsWith(".youtube.com")) {
    const id = getYouTubeId(input);

    return id
      ? {
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
          externalUrl: input,
          playable: true,
        }
      : { embedUrl: "", externalUrl: input, playable: false };
  }

  if (source === "facebook" || host === "facebook.com" || host.endsWith(".facebook.com") || host === "fb.watch") {
    return {
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(input)}&show_text=false`,
      externalUrl: input,
      playable: true,
    };
  }

  if (source === "twitch" || host === "twitch.tv" || host.endsWith(".twitch.tv")) {
    const parts = url.pathname.split("/").filter(Boolean);
    const channel = parts[0];

    if (channel && channel !== "videos" && channel !== "directory") {
      return {
        embedUrl: `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${encodeURIComponent(window.location.hostname)}`,
        externalUrl: input,
        playable: true,
      };
    }

    if (parts[0] === "videos" && parts[1]) {
      return {
        embedUrl: `https://player.twitch.tv/?video=${encodeURIComponent(parts[1])}&parent=${encodeURIComponent(window.location.hostname)}`,
        externalUrl: input,
        playable: true,
      };
    }
  }

  if (source === "vimeo" || host === "vimeo.com" || host.endsWith(".vimeo.com")) {
    const match = url.pathname.match(/\/(?:event\/)?(\d+)/);

    if (match) {
      return {
        embedUrl: `https://player.vimeo.com/video/${match[1]}`,
        externalUrl: input,
        playable: true,
      };
    }
  }

  if (
    source === "hls" ||
    source === "custom" ||
    url.pathname.toLowerCase().endsWith(".m3u8")
  ) {
    return {
      embedUrl: "",
      externalUrl: input,
      playable: true,
      hlsUrl: input,
    };
  }

  return {
    embedUrl: "",
    externalUrl: input,
    playable: false,
  };
}

function formatServiceDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return { day: "UPCOMING", time: "Time to be announced" };
  }

  return {
    day: date.toLocaleDateString("en-US", {
      weekday: "long",
    }).toUpperCase(),
    time: date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
  };
}

function getVisitorToken() {
  const storageKey = "grace-love-live-visitor";

  try {
    let token = window.localStorage.getItem(storageKey);

    if (!token) {
      token =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      window.localStorage.setItem(storageKey, token);
    }

    return token;
  } catch {
    return null;
  }
}

export default function Live() {
  const [settings, setSettings] = useState({
    title: "Grace Love Live",
    youtube_video_id: import.meta.env.VITE_YOUTUBE_VIDEO_ID || "",
    source_type: "youtube",
    stream_url: "",
    is_live: false,
  });

  const [services, setServices] = useState([]);
  const [messages, setMessages] = useState([]);

  const [chatName, setChatName] = useState("");
  const [chatText, setChatText] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatNotice, setChatNotice] = useState("");

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [likeLoading, setLikeLoading] = useState(false);

  const [name, setName] = useState("");
  const [prayerRequest, setPrayerRequest] = useState("");
  const [privateRequest, setPrivateRequest] = useState(true);
  const [prayerLoading, setPrayerLoading] = useState(false);
  const [prayerNotice, setPrayerNotice] = useState("");

  const [shareNotice, setShareNotice] = useState("");
  const [pageNotice, setPageNotice] = useState("");

  const streamValue =
    settings.stream_url || settings.youtube_video_id || "";

  const stream = getStreamDetails(settings.source_type, streamValue);

  const loadSettings = useCallback(async () => {
    const { data, error } = await supabase
      .from("live_settings")
      .select("title, youtube_video_id, source_type, stream_url, is_live")
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Unable to load live settings:", error.message);
      setPageNotice("We could not load the livestream settings.");
      return;
    }

    if (data) {
      setSettings({
        title: data.title || "Grace Love Live",
        youtube_video_id: data.youtube_video_id || "",
        source_type: data.source_type || "youtube",
        stream_url: data.stream_url || "",
        is_live: Boolean(data.is_live),
      });
    }
  }, []);

  const loadServices = useCallback(async () => {
    const { data, error } = await supabase
      .from("live_services")
      .select("id, title, description, service_date, duration_minutes")
      .eq("is_published", true)
      .gte("service_date", new Date().toISOString())
      .order("service_date", { ascending: true })
      .limit(6);

    if (error) {
      console.error("Unable to load services:", error.message);
      return;
    }

    setServices(data || []);
  }, []);

  const loadChat = useCallback(async () => {
    const { data, error } = await supabase
      .from("live_chat_messages")
      .select("id, display_name, message, created_at")
      .order("created_at", { ascending: false })
      .limit(MAX_MESSAGES);

    if (error) {
      console.error("Unable to load live chat:", error.message);
      return;
    }

    setMessages(
      (data || []).reverse().map((item) => ({
        ...item,
        name: item.display_name,
      }))
    );
  }, []);

  const loadLikes = useCallback(async () => {
    const { count, error } = await supabase
      .from("live_likes")
      .select("id", { count: "exact", head: true });

    if (error) {
      console.error("Unable to load likes:", error.message);
      return;
    }

    setLikeCount(count || 0);
  }, []);

  useEffect(() => {
    let active = true;

    const loadPage = async () => {
      await Promise.all([
        loadSettings(),
        loadServices(),
        loadChat(),
        loadLikes(),
      ]);

      if (!active) return;
    };

    loadPage();

    const chatTimer = window.setInterval(() => {
      if (active) loadChat();
    }, 10000);

    const pageTimer = window.setInterval(() => {
      if (active) {
        loadSettings();
        loadServices();
        loadLikes();
      }
    }, 30000);

    return () => {
      active = false;
      window.clearInterval(chatTimer);
      window.clearInterval(pageTimer);
    };
  }, [loadSettings, loadServices, loadChat, loadLikes]);

  async function handleLike() {
    if (liked || likeLoading) return;

    const token = getVisitorToken();

    if (!token) {
      setPageNotice("Please enable browser storage to like the service.");
      return;
    }

    setLikeLoading(true);
    setPageNotice("");

    try {
      const { error } = await supabase
        .from("live_likes")
        .insert({ visitor_token: token });

      if (error) {
        if (error.code === "23505") {
          setLiked(true);
          return;
        }

        throw error;
      }

      setLiked(true);
      await loadLikes();
    } catch (error) {
      console.error("Unable to save like:", error.message);
      setPageNotice("Your like could not be saved. Please try again.");
    } finally {
      setLikeLoading(false);
    }
  }

  async function handleChatSubmit(event) {
    event.preventDefault();

    const message = chatText.trim();
    const displayName = chatName.trim() || "Guest";

    if (!message) return;

    if (message.length > 1000 || displayName.length > 60) {
      setChatNotice("Please shorten your name or message.");
      return;
    }

    setChatLoading(true);
    setChatNotice("");

    try {
      const { error } = await supabase
        .from("live_chat_messages")
        .insert({ display_name: displayName, message });

      if (error) throw error;

      setChatText("");
      setChatNotice("Your comment has been sent.");
      await loadChat();
    } catch (error) {
      console.error("Unable to send chat message:", error.message);
      setChatNotice("Your comment could not be sent. Please try again.");
    } finally {
      setChatLoading(false);
    }
  }

  async function handlePrayerSubmit(event) {
    event.preventDefault();
    setPrayerNotice("");

    const requestText = prayerRequest.trim();
    const displayName = name.trim() || "Anonymous";

    if (!requestText) {
      setPrayerNotice("Please enter your prayer request.");
      return;
    }

    if (requestText.length > 3000 || displayName.length > 60) {
      setPrayerNotice("Please shorten your name or prayer request.");
      return;
    }

    setPrayerLoading(true);

    try {
      const { error } = await supabase
        .from("live_prayer_requests")
        .insert({
          display_name: displayName,
          request_text: requestText,
          is_private: privateRequest,
          status: "pending",
        });

      if (error) throw error;

      setPrayerRequest("");
      setPrayerNotice(
        "Thank you. Your prayer request has been submitted."
      );
    } catch (error) {
      console.error("Unable to submit prayer request:", error.message);
      setPrayerNotice(
        "Your prayer request could not be submitted. Please try again."
      );
    } finally {
      setPrayerLoading(false);
    }
  }

  async function handleShare() {
    setShareNotice("");

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Grace Love International Ministries",
          text: "Join us for worship and prayer.",
          url: window.location.href,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setShareNotice("Livestream link copied successfully.");
      } else {
        setShareNotice("Copy this page's address to share the livestream.");
      }
    } catch {
      setShareNotice("You can share this page using its browser address.");
    }
  }

  function renderPlayer() {
    if (!streamValue || (!stream.embedUrl && !stream.hlsUrl)) {
      return (
        <div className="live-video-placeholder">
          <div className="live-video-icon">
            <Video size={36} />
          </div>
          <span className="live-placeholder-label">
            GRACE LOVE INTERNATIONAL MINISTRIES
          </span>
          <h3>Our Live Worship Service</h3>
          <p>
            Our livestream is not available right now. Please check back
            when the service begins.
          </p>
          <span className="live-viewer-message">
            Thank you for worshipping with our church family.
          </span>
        </div>
      );
    }

    if (stream.hlsUrl) {
      return (
        <div className="live-video-placeholder">
          <div className="live-video-icon">
            <Video size={36} />
          </div>
          <h3>Custom livestream</h3>
          <p>
            This stream uses HLS. To play it directly in this page across
            browsers, install HLS.js and connect it to a video element.
          </p>
          <a
            className="live-primary-button"
            href={stream.hlsUrl}
            target="_blank"
            rel="noreferrer"
          >
            Open stream <ExternalLink size={17} />
          </a>
        </div>
      );
    }

    return (
      <iframe
        src={stream.embedUrl}
        title="Grace Love International Ministries Live Worship"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    );
  }

  return (
    <main className="church-live-page">
      <section className="live-hero">
        <div className="live-container live-hero-content">
          <span className="live-eyebrow">
            <Radio size={17} />
            GRACE LOVE INTERNATIONAL MINISTRIES
          </span>

          <h1>
            WORSHIP WITH US.
            <br />
            <span>WHEREVER YOU ARE.</span>
          </h1>

          <p>
            One church, one family, one faith. Join us online for worship,
            the Word, prayer, and a life-changing encounter with God.
          </p>

          <a href="#live-stream" className="live-primary-button">
            <Play size={18} fill="currentColor" />
            Watch Live
          </a>

          <div className="live-hero-note">
            CONNECT <span>·</span> GROW <span>·</span> CELEBRATE
          </div>
        </div>
      </section>

      <section className="live-stream-section" id="live-stream">
        <div className="live-container">
          <div className="live-section-heading">
            <div>
              <span className="live-section-label">JOIN THE SERVICE</span>
              <h2>Experience the Service Live</h2>
              <p>
                Watch, share encouragement, and pray with our church family.
              </p>
            </div>

            <div className="live-status">
              <span
                className={`live-status-dot ${
                  settings.is_live ? "" : "is-offline"
                }`}
              />
              {settings.is_live ? "LIVE NOW" : "ONLINE WORSHIP"}
            </div>
          </div>

          <div className="live-stream-layout">
            <div className="live-video-column">
              <div className="live-video-frame">
                {renderPlayer()}

                {settings.is_live && stream.embedUrl && (
                  <span className="live-badge">● LIVE</span>
                )}
              </div>

              {stream.externalUrl && (
                <a
                  className="live-card-link"
                  href={stream.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Watch on the streaming platform
                  <ExternalLink size={16} />
                </a>
              )}

              <div className="live-video-caption">
                <div className="live-video-caption-icon">
                  <Church size={24} />
                </div>
                <div>
                  <h3>{settings.title}</h3>
                  <p>CONNECT · GROW · CELEBRATE</p>
                </div>
              </div>

              <div className="live-viewer-actions">
                <button
                  type="button"
                  className={liked ? "is-liked" : ""}
                  onClick={handleLike}
                  disabled={liked || likeLoading}
                  aria-pressed={liked}
                >
                  <ThumbsUp size={19} />
                  {liked ? "Liked" : "Like Service"}
                  <span>{likeCount}</span>
                </button>

                <a href="#live-chat">
                  <MessageCircle size={19} />
                  Comment
                </a>

                <a href="#prayer-request">
                  <HeartHandshake size={19} />
                  Request Prayer
                </a>

                <button type="button" onClick={handleShare}>
                  <Share2 size={18} />
                  Share
                </button>
              </div>

              {pageNotice && (
                <p className="live-notice" role="status">
                  {pageNotice}
                </p>
              )}

              {shareNotice && (
                <p className="live-notice" role="status">
                  {shareNotice}
                </p>
              )}

              <div className="live-community-banner">
                <Users size={23} />
                <div>
                  <h3>Worship Together</h3>
                  <p>
                    Send encouragement, greet other viewers, and join the
                    conversation during the service.
                  </p>
                </div>
                <a href="#live-chat" aria-label="Go to live chat">
                  <ArrowUpRight size={20} />
                </a>
              </div>
            </div>

            <aside className="live-sidebar">
              <div className="live-sidebar-card" id="live-chat">
                <div className="live-card-heading">
                  <MessageCircle size={22} />
                  <h3>Live Chat</h3>
                  <span>{messages.length} messages</span>
                </div>

                <div className="live-chat-messages">
                  {messages.length ? (
                    messages.map((item) => (
                      <div className="live-chat-message" key={item.id}>
                        <span className="live-avatar">
                          {(item.name || "G").charAt(0).toUpperCase()}
                        </span>
                        <div className="live-chat-message-content">
                          <strong>{item.name || "Guest"}</strong>
                          <p>{item.message}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="live-empty-chat">
                      <MessageCircle size={30} />
                      <p>
                        Be the first to share a greeting or encouragement.
                      </p>
                    </div>
                  )}
                </div>

                <form className="live-chat-form" onSubmit={handleChatSubmit}>
                  <input
                    type="text"
                    value={chatName}
                    onChange={(event) => setChatName(event.target.value)}
                    placeholder="Your name (optional)"
                    aria-label="Your name"
                    maxLength={60}
                  />

                  <div className="live-chat-input-row">
                    <input
                      type="text"
                      value={chatText}
                      onChange={(event) => setChatText(event.target.value)}
                      placeholder="Write a comment..."
                      aria-label="Write a comment"
                      maxLength={1000}
                      required
                    />
                    <button
                      type="submit"
                      aria-label="Send comment"
                      disabled={chatLoading}
                    >
                      <Send size={18} />
                    </button>
                  </div>
                </form>

                {chatNotice && (
                  <p className="live-notice" role="status">
                    {chatNotice}
                  </p>
                )}

                <small className="live-privacy-note">
                  Please communicate respectfully and encourage one another.
                </small>
              </div>

              <div className="live-sidebar-card live-prayer-card">
                <div className="live-card-icon">
                  <HeartHandshake size={25} />
                </div>
                <h3>Prayer Request</h3>
                <p>
                  Whatever you are going through, our prayer team is here
                  to pray with you.
                </p>
                <a href="#prayer-request" className="live-card-link">
                  Share Your Prayer Request
                  <ArrowUpRight size={16} />
                </a>
                <small>
                  <LockKeyhole size={13} />
                  You can request prayer privately.
                </small>
              </div>

              <div className="live-sidebar-card">
                <div className="live-card-icon">
                  <Heart size={23} />
                </div>
                <span className="live-section-label">YOU BELONG HERE</span>
                <h3>Welcome Home</h3>
                <p>
                  Whether you are watching from home or across the world,
                  we are glad you are part of our church family.
                </p>
                <a href="/visit" className="live-card-link">
                  Plan Your Visit <ArrowUpRight size={16} />
                </a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="live-services-section">
        <div className="live-container">
          <div className="live-section-heading">
            <div>
              <span className="live-section-label">COME AND GROW</span>
              <h2>Our Service Gatherings</h2>
              <p>
                Make time for worship, prayer, fellowship, and God's Word.
              </p>
            </div>
          </div>

          <div className="live-services-grid">
            {services.length ? (
              services.map((service) => {
                const formatted = formatServiceDate(service.service_date);

                return (
                  <article className="live-service-card" key={service.id}>
                    <div className="live-service-top">
                      <span>{formatted.day}</span>
                      <CalendarDays size={22} />
                    </div>
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                    <div className="live-service-time">
                      <Clock3 size={17} />
                      {formatted.time}
                    </div>
                  </article>
                );
              })
            ) : (
              <article className="live-service-card">
                <div className="live-service-top">
                  <span>COMING SOON</span>
                  <CalendarDays size={22} />
                </div>
                <h3>Upcoming Services</h3>
                <p>
                  Our upcoming service schedule will appear here once it has
                  been published by the church administrator.
                </p>
              </article>
            )}
          </div>
        </div>
      </section>

      <section className="live-prayer-section" id="prayer-request">
        <div className="live-container live-prayer-layout">
          <div className="live-prayer-copy">
            <div className="live-prayer-icon">
              <HeartHandshake size={28} />
            </div>
            <span className="live-section-label">WE'RE HERE FOR YOU</span>
            <h2>
              How Can
              <br />
              We Pray for You?
            </h2>
            <p>
              You do not have to walk through life's challenges alone.
              Share your prayer request with us.
            </p>
            <div className="live-prayer-verse">
              “For where two or three gather in my name, there am I with
              them.”
              <span>MATTHEW 18:20</span>
            </div>
          </div>

          <form className="live-prayer-form" onSubmit={handlePrayerSubmit}>
            <h3>Share Your Prayer Request</h3>
            <p>
              Tell us how we can pray for you. Your name is optional.
            </p>

            <label htmlFor="live-prayer-name">Your Name</label>
            <input
              id="live-prayer-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter your name"
              maxLength={60}
            />

            <label htmlFor="live-prayer-message">Prayer Request</label>
            <textarea
              id="live-prayer-message"
              rows={5}
              value={prayerRequest}
              onChange={(event) => setPrayerRequest(event.target.value)}
              placeholder="How can we pray for you?"
              maxLength={3000}
              required
            />

            <label className="live-checkbox">
              <input
                type="checkbox"
                checked={privateRequest}
                onChange={(event) => setPrivateRequest(event.target.checked)}
              />
              <span>Keep this private for the prayer team only</span>
            </label>

            {prayerNotice && (
              <div className="live-notice" role="status" aria-live="polite">
                {prayerNotice}
              </div>
            )}

            <button
              type="submit"
              className="live-prayer-submit"
              disabled={prayerLoading}
            >
              <Send size={17} />
              {prayerLoading ? "Submitting..." : "Submit Prayer Request"}
            </button>

            <small>
              Prayer requests are not publicly readable. Only authorized
              administrators should be allowed to manage them.
            </small>
          </form>
        </div>
      </section>
    </main>
  );
}
