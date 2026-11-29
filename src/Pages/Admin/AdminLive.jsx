
import { useCallback, useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Edit3,
  ExternalLink,
  Gauge,
  HeartHandshake,
  Link2,
  MessageSquare,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Trash2,
  TrendingUp,
  Users,
  Video,
  X,
} from "lucide-react";

import AdminHeader from "../../Components/AdminHeader";
import { supabase } from "../../supabaseClient";
import "./AdminLive.css";

const EMPTY_SERVICE = {
  day: "Sunday",
  title: "",
  description: "",
  time: "",
};

const INITIAL_CONFIG = {
  streamUrl: "",
  sourceType: "youtube",
  title: "Sunday Worship — Praise & Prayer Live Stream",
};

const INITIAL_STATS = {
  viewers: "—",
  peakViewers: "—",
  uptime: "—",
  bitrate: "—",
  live: false,
  platform: "YouTube",
};

const SERVICE_DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const STREAM_SOURCES = [
  { value: "youtube", label: "YouTube" },
  { value: "facebook", label: "Facebook Live" },
  { value: "tiktok", label: "TikTok LIVE" },
  { value: "twitch", label: "Twitch" },
  { value: "vimeo", label: "Vimeo" },
  { value: "hls", label: "HLS / .m3u8 stream" },
  { value: "custom", label: "Other / custom URL" },
];

function getErrorMessage(error) {
  return error?.message || "Something went wrong. Please try again.";
}

function getYouTubeId(value = "") {
  const input = value.trim();

  if (/^[\w-]{11}$/.test(input)) return input;

  try {
    const url = new URL(input);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtu.be") {
      return url.pathname.split("/").filter(Boolean)[0] || "";
    }

    if (
      host === "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host === "youtube-nocookie.com" ||
      host.endsWith(".youtube-nocookie.com")
    ) {
      const videoId = url.searchParams.get("v");

      if (videoId) return videoId;

      const parts = url.pathname.split("/").filter(Boolean);

      const index = parts.findIndex((part) =>
        ["embed", "live", "shorts"].includes(part)
      );

      return index >= 0 ? parts[index + 1] || "" : "";
    }
  } catch {
    return "";
  }

  return "";
}

function getStreamDetails(sourceType, streamUrl) {
  const input = (streamUrl || "").trim();

  if (!input) {
    return {
      kind: "none",
      embedUrl: "",
      externalUrl: "",
      message: "Enter a stream URL to see its preview.",
    };
  }

  let url;

  try {
    url = new URL(
      sourceType === "youtube" && /^[\w-]{11}$/.test(input)
        ? `https://www.youtube.com/watch?v=${input}`
        : input
    );
  } catch {
    return {
      kind: "none",
      embedUrl: "",
      externalUrl: "",
      message: "Enter a valid stream URL.",
    };
  }

  if (!["https:", "http:"].includes(url.protocol)) {
    return {
      kind: "none",
      embedUrl: "",
      externalUrl: input,
      message: "Use a valid HTTP or HTTPS URL.",
    };
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (sourceType === "youtube") {
    const id = getYouTubeId(input);

    if (!id || id.length !== 11) {
      return {
        kind: "none",
        embedUrl: "",
        externalUrl: input,
        message: "Enter a valid YouTube video or livestream URL.",
      };
    }

    return {
      kind: "iframe",
      embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=0`,
      externalUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`,
      message: "",
    };
  }

  if (sourceType === "facebook") {
    const validFacebook =
      host === "facebook.com" ||
      host.endsWith(".facebook.com") ||
      host === "fb.watch";

    return validFacebook
      ? {
          kind: "iframe",
          embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(input)}&show_text=false`,
          externalUrl: input,
          message:
            "The Facebook video or broadcast must be public and permit embedding.",
        }
      : {
          kind: "none",
          embedUrl: "",
          externalUrl: input,
          message: "Enter a Facebook Live or video URL.",
        };
  }

  if (sourceType === "tiktok") {
    const validTikTok =
      host === "tiktok.com" || host.endsWith(".tiktok.com");

    if (!validTikTok) {
      return {
        kind: "none",
        embedUrl: "",
        externalUrl: input,
        message: "Enter a valid TikTok URL.",
      };
    }

    const videoId = url.pathname.match(/\/video\/(\d+)/)?.[1];

    if (videoId) {
      return {
        kind: "iframe",
        embedUrl: `https://www.tiktok.com/player/v1/${videoId}`,
        externalUrl: input,
        message: "",
      };
    }

    return {
      kind: "external",
      embedUrl: "",
      externalUrl: input,
      message:
        "TikTok LIVE share links do not provide a universal in-page player. Use a compatible stream feed or embedding service.",
    };
  }

  if (sourceType === "twitch") {
    if (host !== "twitch.tv" && !host.endsWith(".twitch.tv")) {
      return {
        kind: "none",
        embedUrl: "",
        externalUrl: input,
        message: "Enter a valid Twitch channel or video URL.",
      };
    }

    const parts = url.pathname.split("/").filter(Boolean);
    const parent = window.location.hostname;

    if (parts[0] === "videos" && parts[1]) {
      return {
        kind: "iframe",
        embedUrl: `https://player.twitch.tv/?video=${encodeURIComponent(parts[1])}&parent=${encodeURIComponent(parent)}`,
        externalUrl: input,
        message: "",
      };
    }

    if (parts[0] && parts[0] !== "directory") {
      return {
        kind: "iframe",
        embedUrl: `https://player.twitch.tv/?channel=${encodeURIComponent(parts[0])}&parent=${encodeURIComponent(parent)}`,
        externalUrl: input,
        message:
          "Twitch requires the correct website hostname. Test the player on your deployed website.",
      };
    }

    return {
      kind: "none",
      embedUrl: "",
      externalUrl: input,
      message: "Enter a valid Twitch channel or video URL.",
    };
  }

  if (sourceType === "vimeo") {
    if (!host.endsWith("vimeo.com")) {
      return {
        kind: "none",
        embedUrl: "",
        externalUrl: input,
        message: "Enter a Vimeo video or event URL.",
      };
    }

    const match = url.pathname.match(/\/(?:event\/)?(\d+)/);

    return match
      ? {
          kind: "iframe",
          embedUrl: `https://player.vimeo.com/video/${match[1]}`,
          externalUrl: input,
          message:
            "The Vimeo video must allow embedding and your account must have access.",
        }
      : {
          kind: "none",
          embedUrl: "",
          externalUrl: input,
          message: "This Vimeo URL does not contain a supported video ID.",
        };
  }

  if (
    sourceType === "hls" ||
    url.pathname.toLowerCase().endsWith(".m3u8")
  ) {
    return {
      kind: "hls",
      embedUrl: "",
      externalUrl: input,
      hlsUrl: input,
      message: "",
    };
  }

  return {
    kind: "external",
    embedUrl: "",
    externalUrl: input,
    message:
      "This URL does not identify a supported embedded player. Use an embeddable player URL or a compatible HLS stream.",
  };
}

function getNextServiceDate(day, time) {
  const dayIndex = SERVICE_DAYS.indexOf(day);

  if (dayIndex < 0) {
    throw new Error("Please select a valid service day.");
  }

  const match = time.trim().match(
    /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?(?:\s*-\s*.*)?$/i
  );

  if (!match) {
    throw new Error("Enter a service time such as 9:00 AM or 14:00.");
  }

  let hours = Number(match[1]);
  const minutes = Number(match[2] || 0);
  const meridiem = (match[3] || "").toUpperCase();

  if (minutes > 59 || hours > 23) {
    throw new Error("Please enter a valid service time.");
  }

  if (meridiem) {
    if (hours < 1 || hours > 12) {
      throw new Error("Please enter a valid AM/PM time.");
    }

    if (meridiem === "AM" && hours === 12) hours = 0;
    if (meridiem === "PM" && hours !== 12) hours += 12;
  }

  const date = new Date();
  const difference = (dayIndex - date.getDay() + 7) % 7;

  date.setDate(date.getDate() + difference);
  date.setHours(hours, minutes, 0, 0);

  if (date <= new Date()) date.setDate(date.getDate() + 7);

  return date;
}

function formatServiceTime(dateValue) {
  if (!dateValue) return "";

  return new Date(dateValue).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function normalizeService(row) {
  const date = new Date(row.service_date);

  return {
    ...row,
    day: SERVICE_DAYS[date.getDay()],
    time: formatServiceTime(row.service_date),
    description: row.description || "",
  };
}

function StatCard({ icon: Icon, label, value, description }) {
  return (
    <article className="admin-live-stat-card">
      <div className="admin-live-stat-icon">
        <Icon size={20} />
      </div>

      <div className="admin-live-stat-content">
        <span className="admin-live-stat-label">{label}</span>
        <strong className="admin-live-stat-value">{value}</strong>
        <span className="admin-live-stat-description">{description}</span>
      </div>
    </article>
  );
}

function ServiceForm({
  service,
  onChange,
  onSubmit,
  onCancel,
  saving,
  editing,
}) {
  return (
    <form className="admin-live-service-form" onSubmit={onSubmit}>
      <div className="admin-live-form-heading">
        <div>
          <span className="admin-live-eyebrow">
            {editing ? "UPDATE SERVICE" : "NEW SERVICE"}
          </span>
          <h3>{editing ? "Edit service details" : "Create a service"}</h3>
        </div>

        <button
          type="button"
          className="admin-live-icon-button"
          onClick={onCancel}
          aria-label="Close service form"
        >
          <X size={19} />
        </button>
      </div>

      <div className="admin-live-form-grid">
        <label className="admin-live-field">
          <span>Service title</span>
          <input
            name="title"
            value={service.title}
            onChange={onChange}
            placeholder="Sunday Worship Service"
            required
            maxLength={100}
          />
        </label>

        <label className="admin-live-field">
          <span>Day of the week</span>
          <select name="day" value={service.day} onChange={onChange}>
            {SERVICE_DAYS.map((day) => (
              <option key={day} value={day}>
                {day}
              </option>
            ))}
          </select>
        </label>

        <label className="admin-live-field">
          <span>Service time</span>
          <input
            name="time"
            value={service.time}
            onChange={onChange}
            placeholder="9:00 AM"
            required
            maxLength={80}
          />
        </label>

        <label className="admin-live-field admin-live-field-full">
          <span>Description</span>
          <textarea
            name="description"
            value={service.description}
            onChange={onChange}
            placeholder="Describe what members and visitors can expect."
            rows={4}
            maxLength={500}
          />
        </label>
      </div>

      <div className="admin-live-form-actions">
        <button
          type="button"
          className="admin-live-button admin-live-button-secondary"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="admin-live-button admin-live-button-primary"
          disabled={saving}
        >
          {saving ? (
            <RefreshCw size={17} className="admin-live-spin" />
          ) : (
            <Save size={17} />
          )}
          {saving ? "Saving..." : editing ? "Update service" : "Save service"}
        </button>
      </div>
    </form>
  );
}

function HlsStreamPreview({ src }) {
  const videoRef = useRef(null);
  const [playerError, setPlayerError] = useState("");

  useEffect(() => {
    const video = videoRef.current;

    if (!video || !src) return;

    let hls;

    setPlayerError("");

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
    } else if (Hls.isSupported()) {
      hls = new Hls();

      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setPlayerError(
            "The stream could not be played. Check the stream URL, CORS settings, and whether the broadcast is active."
          );
        }
      });
    } else {
      setPlayerError("This browser does not support HLS playback.");
    }

    return () => {
      if (hls) hls.destroy();

      video.removeAttribute("src");
      video.load();
    };
  }, [src]);

  return (
    <div style={{ width: "100%" }}>
      <video
        ref={videoRef}
        controls
        playsInline
        style={{
          display: "block",
          width: "100%",
          minHeight: "260px",
          maxHeight: "520px",
          background: "#071b14",
          objectFit: "contain",
        }}
      >
        Your browser does not support this live stream.
      </video>

      {playerError && (
        <p role="alert" style={{ padding: "12px", color: "#b42318" }}>
          {playerError}
        </p>
      )}
    </div>
  );
}

export default function AdminLive() {
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [settingsId, setSettingsId] = useState(null);
  const [services, setServices] = useState([]);
  const [prayers, setPrayers] = useState([]);
  const [messages, setMessages] = useState([]);

  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [showServiceForm, setShowServiceForm] = useState(false);

  const [savingService, setSavingService] = useState(false);
  const [deletingServiceId, setDeletingServiceId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loadingServices, setLoadingServices] = useState(true);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [serviceError, setServiceError] = useState("");

  // Load services independently.
  const loadServices = useCallback(async () => {
    setLoadingServices(true);
    setServiceError("");

    try {
      const { data, error: queryError } = await supabase
        .from("live_services")
        .select("*")
        .order("service_date", { ascending: true });

      if (queryError) throw queryError;

      setServices((data || []).map(normalizeService));
    } catch (err) {
      setServiceError(getErrorMessage(err));
    } finally {
      setLoadingServices(false);
    }
  }, []);

  // Load settings separately so a prayer/chat error cannot prevent
  // the settings ID from being loaded.
  const loadDashboard = useCallback(async () => {
    const { data: settings, error: settingsError } = await supabase
      .from("live_settings")
      .select("*")
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (settingsError) {
      setError(`Live settings: ${settingsError.message}`);
      return;
    }

    if (settings) {
      setSettingsId(settings.id);

      setConfig({
        streamUrl: settings.stream_url || settings.youtube_video_id || "",
        sourceType: settings.source_type || "youtube",
        title: settings.title || INITIAL_CONFIG.title,
      });

      const source = STREAM_SOURCES.find(
        (item) => item.value === (settings.source_type || "youtube")
      );

      setStats((previous) => ({
        ...previous,
        live: Boolean(settings.is_live),
        platform: source?.label || "Custom stream",
      }));
    } else {
      setSettingsId(null);
    }

    // Prayer requests are loaded independently.
    const { data: prayerData, error: prayerError } = await supabase
      .from("live_prayer_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (prayerError) {
      console.error("Prayer requests error:", prayerError);
    } else {
      setPrayers(prayerData || []);
    }

    // Chat messages are loaded independently.
    const { data: chatData, error: chatError } = await supabase
      .from("live_chat_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (chatError) {
      console.error("Chat messages error:", chatError);
    } else {
      setMessages(chatData || []);
    }

    setError("");
  }, []);

  useEffect(() => {
    loadServices();
    loadDashboard();

    const interval = window.setInterval(() => {
      loadDashboard();
    }, 60000);

    return () => window.clearInterval(interval);
  }, [loadServices, loadDashboard]);

  function updateConfig(event) {
    const { name, value } = event.target;

    setConfig((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function updateServiceForm(event) {
    const { name, value } = event.target;

    setServiceForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openAddServiceForm() {
    setEditingServiceId(null);
    setServiceForm(EMPTY_SERVICE);
    setServiceError("");
    setShowServiceForm(true);
  }

  function openEditServiceForm(service) {
    setEditingServiceId(service.id);

    setServiceForm({
      day: service.day || "Sunday",
      title: service.title || "",
      description: service.description || "",
      time: service.time || "",
    });

    setServiceError("");
    setShowServiceForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function closeServiceForm() {
    if (savingService) return;

    setShowServiceForm(false);
    setEditingServiceId(null);
    setServiceForm(EMPTY_SERVICE);
  }

  async function saveService(event) {
    event.preventDefault();

    setSavingService(true);
    setServiceError("");
    setNotice("");
    setError("");

    const wasEditing = editingServiceId !== null;

    try {
      const serviceDate = getNextServiceDate(
        serviceForm.day,
        serviceForm.time
      );

      const payload = {
        title: serviceForm.title.trim(),
        description: serviceForm.description.trim(),
        service_date: serviceDate.toISOString(),
        duration_minutes: 60,
        is_published: true,
      };

      const result = wasEditing
        ? await supabase
            .from("live_services")
            .update(payload)
            .eq("id", editingServiceId)
            .select()
            .single()
        : await supabase
            .from("live_services")
            .insert(payload)
            .select()
            .single();

      if (result.error) throw result.error;

      if (!result.data) {
        throw new Error("Supabase did not return the saved service.");
      }

      await loadServices();

      setShowServiceForm(false);
      setEditingServiceId(null);
      setServiceForm(EMPTY_SERVICE);

      setNotice(
        wasEditing
          ? "Service updated successfully."
          : "Service added successfully."
      );
    } catch (err) {
      setServiceError(getErrorMessage(err));
    } finally {
      setSavingService(false);
    }
  }

  async function deleteService(service) {
    if (!service?.id) {
      setServiceError("This service has no valid ID.");
      return;
    }

    if (!window.confirm(`Delete "${service.title}"?`)) return;

    setDeletingServiceId(service.id);
    setServiceError("");
    setNotice("");

    try {
      const { error: deleteError } = await supabase
        .from("live_services")
        .delete()
        .eq("id", service.id);

      if (deleteError) throw deleteError;

      setNotice("Service deleted successfully.");

      await loadServices();
    } catch (err) {
      setServiceError(getErrorMessage(err));
    } finally {
      setDeletingServiceId(null);
    }
  }

  // Save settings by finding and updating the existing row.
  async function saveConfig(event) {
    event.preventDefault();

    setBusy(true);
    setNotice("");
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("You are not logged in. Please sign in again.");
      }

      if (user.app_metadata?.role !== "admin") {
        throw new Error(
          `Your account does not have the required admin role. Current role: ${user.app_metadata?.role || "missing"}.`
        );
      }

      const streamUrl = config.streamUrl.trim();

      if (!streamUrl) {
        throw new Error("Enter a stream URL before saving.");
      }

      if (
        config.sourceType === "youtube" &&
        !getYouTubeId(streamUrl)
      ) {
        throw new Error("Enter a valid YouTube URL or video ID.");
      }

      const stream = getStreamDetails(config.sourceType, streamUrl);

      if (stream.kind === "none") {
        throw new Error(stream.message || "Please check your stream URL.");
      }

      const payload = {
        title: config.title.trim(),
        source_type: config.sourceType,
        stream_url: streamUrl,
        youtube_video_id:
          config.sourceType === "youtube" ? getYouTubeId(streamUrl) : "",
        updated_at: new Date().toISOString(),
      };

      // Always retrieve the existing row before saving.
      const { data: existing, error: findError } = await supabase
        .from("live_settings")
        .select("id")
        .order("id", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (findError) throw findError;

      let result;

      if (existing?.id) {
        // Your existing database row (currently ID 1) is updated here.
        result = await supabase
          .from("live_settings")
          .update(payload)
          .eq("id", existing.id)
          .select("id")
          .single();
      } else {
        // Insert only if there genuinely is no existing settings row.
        result = await supabase
          .from("live_settings")
          .insert({
            ...payload,
            is_live: false,
          })
          .select("id")
          .single();
      }

      if (result.error) throw result.error;

      if (!result.data?.id) {
        throw new Error("Supabase did not return the saved settings ID.");
      }

      setSettingsId(result.data.id);

      setNotice("Live stream settings saved successfully.");
    } catch (err) {
      console.error("Live settings save error:", err);

      setError(
        `${getErrorMessage(err)}${err.code ? ` (Database code: ${err.code})` : ""}`
      );
    } finally {
      setBusy(false);
    }
  }

  async function setStreamLive(isLive) {
    setBusy(true);
    setNotice("");
    setError("");

    try {
      const {
        data: existing,
        error: findError,
      } = await supabase
        .from("live_settings")
        .select("id")
        .order("id", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (findError) throw findError;

      if (!existing?.id) {
        throw new Error("Save the stream settings before changing live status.");
      }

      const { data, error: updateError } = await supabase
        .from("live_settings")
        .update({
          is_live: isLive,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .select("id")
        .single();

      if (updateError) throw updateError;

      if (!data?.id) {
        throw new Error("Live status was not updated. Check admin permissions.");
      }

      setSettingsId(data.id);

      setStats((previous) => ({
        ...previous,
        live: isLive,
      }));

      setNotice(
        isLive
          ? "Website live status enabled. This does not start the broadcast."
          : "Website live status disabled. This does not stop the broadcast."
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function updatePrayerStatus(prayer, status) {
    setError("");
    setNotice("");

    try {
      const { data, error: updateError } = await supabase
        .from("live_prayer_requests")
        .update({ status })
        .eq("id", prayer.id)
        .select("id")
        .maybeSingle();

      if (updateError) throw updateError;

      if (!data?.id) {
        throw new Error("Prayer status was not updated. Check admin permissions.");
      }

      setPrayers((previous) =>
        previous.map((item) =>
          item.id === prayer.id ? { ...item, status } : item
        )
      );

      setNotice("Prayer request status updated.");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const stream = getStreamDetails(config.sourceType, config.streamUrl);

  return (
    <div className="admin-live-page">
      <AdminHeader />

      <main className="admin-live-main">
        <section className="admin-live-page-heading">
          <div>
            <span className="admin-live-eyebrow">
              GRACE LOVE INTERNATIONAL MINISTRIES
            </span>

            <h1>Live & Services</h1>

            <p>
              Manage broadcasts, weekly services, prayer requests, and live chat.
            </p>
          </div>

          <div className="admin-live-status">
            <span
              className={`admin-live-status-dot ${stats.live ? "is-live" : ""}`}
            />
            {stats.live ? "Marked as live" : "Stream offline"}
          </div>
        </section>

        {(notice || error) && (
          <div
            className={`admin-live-alert ${error ? "admin-live-alert-error" : ""}`}
            role={error ? "alert" : "status"}
          >
            {error ? <CircleAlert size={19} /> : <CheckCircle2 size={19} />}

            <span>{error || notice}</span>

            <button
              type="button"
              onClick={() => {
                setNotice("");
                setError("");
              }}
              aria-label="Dismiss notification"
            >
              <X size={17} />
            </button>
          </div>
        )}

        <section className="admin-live-stats-grid">
          <StatCard
            icon={Users}
            label="Current viewers"
            value={stats.viewers}
            description="Requires provider analytics"
          />

          <StatCard
            icon={TrendingUp}
            label="Peak viewers"
            value={stats.peakViewers}
            description="Requires provider analytics"
          />

          <StatCard
            icon={Clock3}
            label="Stream uptime"
            value={stats.uptime}
            description="Requires streaming backend"
          />

          <StatCard
            icon={Gauge}
            label="Stream bitrate"
            value={stats.bitrate}
            description="Requires streaming backend"
          />
        </section>

        <section
          className="admin-live-panel admin-live-services-panel"
          id="service-schedule"
        >
          <div className="admin-live-panel-heading">
            <div className="admin-live-panel-title">
              <div className="admin-live-panel-icon">
                <CalendarDays size={21} />
              </div>

              <div>
                <span className="admin-live-eyebrow">WEEKLY PROGRAMME</span>
                <h2>Service Schedule</h2>
                <p>Manage the services displayed on your public Live page.</p>
              </div>
            </div>

            <div className="admin-live-panel-actions">
              <button
                type="button"
                className="admin-live-button admin-live-button-secondary"
                onClick={loadServices}
                disabled={loadingServices}
              >
                <RefreshCw
                  size={17}
                  className={loadingServices ? "admin-live-spin" : ""}
                />
                Refresh
              </button>

              <button
                type="button"
                className="admin-live-button admin-live-button-primary"
                onClick={openAddServiceForm}
              >
                <Plus size={18} /> Add service
              </button>
            </div>
          </div>

          {serviceError && (
            <div
              className="admin-live-alert admin-live-alert-error"
              role="alert"
            >
              <CircleAlert size={19} />
              <span>{serviceError}</span>
            </div>
          )}

          {showServiceForm && (
            <ServiceForm
              service={serviceForm}
              onChange={updateServiceForm}
              onSubmit={saveService}
              onCancel={closeServiceForm}
              saving={savingService}
              editing={editingServiceId !== null}
            />
          )}

          {loadingServices ? (
            <div className="admin-live-empty-state">
              <RefreshCw size={24} className="admin-live-spin" />
              <p>Loading service schedule...</p>
            </div>
          ) : services.length === 0 ? (
            <div className="admin-live-empty-state">
              <CalendarDays size={34} />
              <h3>No services added yet</h3>
              <p>Add your first service to build your weekly programme.</p>

              <button
                type="button"
                className="admin-live-button admin-live-button-primary"
                onClick={openAddServiceForm}
              >
                <Plus size={17} /> Create first service
              </button>
            </div>
          ) : (
            <div className="admin-live-services-grid">
              {services.map((service) => (
                <article className="admin-live-service-card" key={service.id}>
                  <div className="admin-live-service-card-top">
                    <span className="admin-live-service-day">
                      {service.day}
                    </span>

                    <span className="admin-live-service-time">
                      <Clock3 size={15} /> {service.time}
                    </span>
                  </div>

                  <h3>{service.title}</h3>

                  <p className="admin-live-service-description">
                    {service.description}
                  </p>

                  <div className="admin-live-service-actions">
                    <button
                      type="button"
                      className="admin-live-button admin-live-button-secondary"
                      onClick={() => openEditServiceForm(service)}
                    >
                      <Edit3 size={16} /> Edit
                    </button>

                    <button
                      type="button"
                      className="admin-live-button admin-live-button-danger"
                      onClick={() => deleteService(service)}
                      disabled={deletingServiceId === service.id}
                    >
                      {deletingServiceId === service.id ? (
                        <RefreshCw size={16} className="admin-live-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="admin-live-services-footer">
            <span>
              <CheckCircle2 size={16} /> {services.length}{" "}
              {services.length === 1 ? "service" : "services"} configured
            </span>

            <span>
              <ExternalLink size={15} /> Public page reads published services
              from Supabase.
            </span>
          </div>
        </section>

        <section className="admin-live-content-grid">
          <div className="admin-live-panel">
            <div className="admin-live-panel-heading">
              <div className="admin-live-panel-title">
                <div className="admin-live-panel-icon">
                  <Radio size={21} />
                </div>

                <div>
                  <span className="admin-live-eyebrow">BROADCAST SETTINGS</span>
                  <h2>Live Stream Setup</h2>
                </div>
              </div>
            </div>

            <form className="admin-live-stream-form" onSubmit={saveConfig}>
              <label className="admin-live-field">
                <span>Stream title</span>

                <input
                  name="title"
                  value={config.title}
                  onChange={updateConfig}
                  placeholder="Sunday Worship Service"
                  required
                  maxLength={150}
                />
              </label>

              <label className="admin-live-field">
                <span>Stream source</span>

                <select
                  name="sourceType"
                  value={config.sourceType}
                  onChange={updateConfig}
                >
                  {STREAM_SOURCES.map((source) => (
                    <option key={source.value} value={source.value}>
                      {source.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-live-field">
                <span>Stream URL or video ID</span>

                <div className="admin-live-input-with-icon">
                  <Link2 size={18} />

                  <input
                    name="streamUrl"
                    value={config.streamUrl}
                    onChange={updateConfig}
                    placeholder={
                      config.sourceType === "youtube"
                        ? "Paste YouTube URL or video ID"
                        : config.sourceType === "hls"
                          ? "https://example.com/live/stream.m3u8"
                          : "Paste the platform URL"
                    }
                    required
                  />
                </div>
              </label>

              <p className="admin-live-disclaimer">
                A stream appears here when the platform allows embedding or
                you provide a compatible HLS stream. TikTok LIVE links alone do
                not provide a universal in-page player.
              </p>

              <button
                type="submit"
                className="admin-live-button admin-live-button-primary admin-live-full-button"
                disabled={busy}
              >
                {busy ? (
                  <RefreshCw size={17} className="admin-live-spin" />
                ) : (
                  <Save size={17} />
                )}
                {busy ? "Saving..." : "Save stream settings"}
              </button>
            </form>

            <div className="admin-live-stream-controls">
              <button
                type="button"
                className="admin-live-button admin-live-button-primary"
                onClick={() => setStreamLive(true)}
                disabled={busy || stats.live}
              >
                <Radio size={17} /> Mark live
              </button>

              <button
                type="button"
                className="admin-live-button admin-live-button-danger"
                onClick={() => setStreamLive(false)}
                disabled={busy || !stats.live}
              >
                <Radio size={16} /> Mark offline
              </button>
            </div>

            <p className="admin-live-disclaimer">
              These buttons change the website's status only; they do not start
              or stop the broadcast.
            </p>
          </div>

          <div className="admin-live-panel">
            <div className="admin-live-panel-heading">
              <div className="admin-live-panel-title">
                <div className="admin-live-panel-icon">
                  <Activity size={21} />
                </div>

                <div>
                  <span className="admin-live-eyebrow">MONITOR</span>
                  <h2>Stream Preview</h2>
                </div>
              </div>
            </div>

            <div className="admin-live-preview">
              {stream.kind === "iframe" && stream.embedUrl ? (
                <iframe
                  key={stream.embedUrl}
                  src={stream.embedUrl}
                  title={`${config.title || "Live stream"} preview`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  loading="eager"
                  style={{
                    display: "block",
                    width: "100%",
                    height: "100%",
                    minHeight: "260px",
                    border: 0,
                    background: "#071b14",
                  }}
                />
              ) : stream.kind === "hls" && stream.hlsUrl ? (
                <HlsStreamPreview src={stream.hlsUrl} />
              ) : (
                <div className="admin-live-preview-placeholder">
                  {stream.kind === "external" ? (
                    <ExternalLink size={36} />
                  ) : (
                    <Video size={36} />
                  )}

                  <h3>
                    {stream.kind === "external"
                      ? "External stream"
                      : "Preview unavailable"}
                  </h3>

                  <p>
                    {stream.message || "Check your stream URL and settings."}
                  </p>

                  {stream.externalUrl && (
                    <a
                      href={stream.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="admin-live-button admin-live-button-secondary"
                    >
                      <ExternalLink size={16} /> Open stream
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="admin-live-preview-caption">
              <span
                className={`admin-live-status-dot ${stats.live ? "is-live" : ""}`}
              />

              <span>
                {stats.live ? "Marked as live" : "Waiting for broadcast"} ·{" "}
                {stats.platform}
              </span>
            </div>
          </div>
        </section>

        <section className="admin-live-content-grid">
          <div className="admin-live-panel">
            <div className="admin-live-panel-heading">
              <div className="admin-live-panel-title">
                <div className="admin-live-panel-icon">
                  <HeartHandshake size={21} />
                </div>

                <div>
                  <span className="admin-live-eyebrow">COMMUNITY</span>
                  <h2>Prayer Requests</h2>
                </div>
              </div>

              <span className="admin-live-count">{prayers.length}</span>
            </div>

            {prayers.length === 0 ? (
              <div className="admin-live-small-empty">
                <HeartHandshake size={25} />
                <p>No prayer requests available.</p>
              </div>
            ) : (
              <div className="admin-live-list">
                {prayers.map((prayer) => (
                  <article className="admin-live-list-item" key={prayer.id}>
                    <div className="admin-live-list-item-heading">
                      <strong>{prayer.display_name || "Anonymous"}</strong>

                      <span className="admin-live-reviewed-badge">
                        {(prayer.status || "pending").replace(
                          /^./,
                          (letter) => letter.toUpperCase()
                        )}
                      </span>
                    </div>

                    <p>{prayer.request_text || "No message provided."}</p>

                    <div className="admin-live-service-actions">
                      {["pending", "praying", "answered"].map((status) => (
                        <button
                          type="button"
                          key={status}
                          className="admin-live-button admin-live-button-secondary"
                          disabled={prayer.status === status}
                          onClick={() => updatePrayerStatus(prayer, status)}
                        >
                          {status === "pending"
                            ? "Pending"
                            : status === "praying"
                              ? "Praying"
                              : "Answered"}
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}

            <p className="admin-live-disclaimer">
              Restrict prayer request access to authorized administrators using
              Supabase Row Level Security.
            </p>
          </div>

          <div className="admin-live-panel">
            <div className="admin-live-panel-heading">
              <div className="admin-live-panel-title">
                <div className="admin-live-panel-icon">
                  <MessageSquare size={21} />
                </div>

                <div>
                  <span className="admin-live-eyebrow">CONVERSATION</span>
                  <h2>Recent Live Chat</h2>
                </div>
              </div>

              <span className="admin-live-count">{messages.length}</span>
            </div>

            {messages.length === 0 ? (
              <div className="admin-live-small-empty">
                <MessageSquare size={25} />
                <p>No chat messages available.</p>
              </div>
            ) : (
              <div className="admin-live-list">
                {messages.map((message) => (
                  <article className="admin-live-list-item" key={message.id}>
                    <div className="admin-live-list-item-heading">
                      <strong>{message.display_name || "Viewer"}</strong>

                      <span className="admin-live-chat-time">
                        {message.created_at
                          ? new Date(message.created_at).toLocaleTimeString(
                              [],
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )
                          : ""}
                      </span>
                    </div>

                    <p>{message.message || ""}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <footer className="admin-live-footer">
          <span>Grace Love International Ministries</span>

          <span>
            <Activity size={15} /> Dashboard refreshes every 60 seconds
          </span>
        </footer>
      </main>
    </div>
  );
}
