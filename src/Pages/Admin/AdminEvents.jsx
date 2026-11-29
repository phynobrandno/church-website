
import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock3,
  MapPin,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Upload,
  Star,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../../supabaseClient";
import AdminHeader from "../../Components/AdminHeader";
import "./AdminEvents.css";

const STORAGE_BUCKET = "events-images";

const EMPTY_FORM = {
  title: "",
  category: "Worship",
  event_date: "",
  time: "",
  location: "",
  image: "",
  description: "",
  featured: false,
};

const CATEGORIES = [
  "Worship",
  "Prayer",
  "Youth",
  "Outreach",
  "Fellowship",
];

function formatDate(dateString) {
  if (!dateString) return "Date not set";

  const date = new Date(`${dateString}T12:00:00`);

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchEvents();
  }, []);

  async function fetchEvents() {
    setLoading(true);
    setError("");

    const { data, error: fetchError } = await supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: true });

    if (fetchError) {
      setError(fetchError.message);
      setEvents([]);
    } else {
      setEvents(data || []);
    }

    setLoading(false);
  }

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setImageFile(null);

    const input = document.getElementById("event-image-upload");
    if (input) input.value = "";
  }

  function startEdit(event) {
    setEditingId(event.id);

    setForm({
      title: event.title || "",
      category: event.category || "Worship",
      event_date: event.event_date || "",
      time: event.time || "",
      location: event.location || "",
      image: event.image || "",
      description: event.description || "",
      featured: Boolean(event.featured),
    });

    setImageFile(null);
    setMessage("");
    setError("");

    document.getElementById("event-editor")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  async function uploadImage() {
    if (!imageFile) return form.image;

    const extension =
      imageFile.name.split(".").pop()?.toLowerCase() || "jpg";

    const filePath = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, imageFile, {
        upsert: false,
        contentType: imageFile.type,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const imageUrl = await uploadImage();

      const payload = {
        title: form.title.trim(),
        category: form.category,
        event_date: form.event_date,
        time: form.time.trim(),
        location: form.location.trim(),
        image: imageUrl,
        description: form.description.trim(),
        featured: form.featured,
      };

      if (
        !payload.title ||
        !payload.event_date ||
        !payload.time ||
        !payload.location ||
        !payload.description
      ) {
        throw new Error("Please complete all required event fields.");
      }

      if (editingId !== null) {
        const { error: updateError } = await supabase
          .from("events")
          .update(payload)
          .eq("id", editingId);

        if (updateError) throw updateError;

        setMessage("Event updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("events")
          .insert([payload]);

        if (insertError) throw insertError;

        setMessage("New event added successfully.");
      }

      resetForm();
      await fetchEvents();
    } catch (submitError) {
      setError(submitError.message || "Unable to save the event.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvent(event) {
    const confirmed = window.confirm(
      `Delete "${event.title}"? This cannot be undone.`,
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    const { error: deleteError } = await supabase
      .from("events")
      .delete()
      .eq("id", event.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    if (editingId === event.id) resetForm();

    setEvents((current) =>
      current.filter((item) => item.id !== event.id),
    );

    setMessage("Event deleted successfully.");
  }

  async function toggleFeatured(event) {
    setError("");
    setMessage("");

    const { error: updateError } = await supabase
      .from("events")
      .update({ featured: !event.featured })
      .eq("id", event.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setEvents((current) =>
      current.map((item) =>
        item.id === event.id
          ? { ...item, featured: !event.featured }
          : item,
      ),
    );

    setMessage("Featured status updated.");
  }

  const filteredEvents = events.filter((event) => {
    const term = search.trim().toLowerCase();

    const matchesSearch =
      (event.title || "").toLowerCase().includes(term) ||
      (event.location || "").toLowerCase().includes(term) ||
      (event.description || "").toLowerCase().includes(term);

    const matchesCategory =
      categoryFilter === "All" || event.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="admin-events-page">
      <AdminHeader />

      <main className="admin-events-main">
        <div className="admin-events-heading">
          <div>
            <span className="admin-events-eyebrow">
              GRACE LOVE INTERNATIONAL MINISTRIES
            </span>
            <h1>Events Management</h1>
            <p>
              Create, update, feature, and remove church events.
            </p>
          </div>

          <button
            type="button"
            className="admin-events-refresh"
            onClick={fetchEvents}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {message && (
          <div className="admin-events-message success">
            {message}
          </div>
        )}

        {error && (
          <div className="admin-events-message error">
            {error}
          </div>
        )}

        <section className="admin-events-stats">
          <div className="admin-events-stat">
            <CalendarDays size={22} />
            <div>
              <strong>{events.length}</strong>
              <span>Total events</span>
            </div>
          </div>

          <div className="admin-events-stat">
            <Star size={22} />
            <div>
              <strong>
                {events.filter((event) => event.featured).length}
              </strong>
              <span>Featured events</span>
            </div>
          </div>
        </section>

        <section
          className="admin-events-editor"
          id="event-editor"
        >
          <div className="admin-events-section-title">
            <div>
              <span>EVENT DETAILS</span>
              <h2>{editingId !== null ? "Edit Event" : "Create an Event"}</h2>
            </div>

            {editingId !== null && (
              <button
                type="button"
                className="admin-events-cancel"
                onClick={resetForm}
              >
                <X size={16} />
                Cancel edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="admin-events-form-grid">
              <label>
                Event title *
                <input
                  value={form.title}
                  onChange={(event) =>
                    updateField("title", event.target.value)
                  }
                  placeholder="Sunday Celebration Service"
                  required
                />
              </label>

              <label>
                Category *
                <select
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                  required
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Event date *
                <input
                  type="date"
                  value={form.event_date}
                  onChange={(event) =>
                    updateField("event_date", event.target.value)
                  }
                  required
                />
              </label>

              <label>
                Event time *
                <input
                  value={form.time}
                  onChange={(event) =>
                    updateField("time", event.target.value)
                  }
                  placeholder="9:00 AM – 12:00 PM"
                  required
                />
              </label>

              <label className="admin-events-full-width">
                Location *
                <input
                  value={form.location}
                  onChange={(event) =>
                    updateField("location", event.target.value)
                  }
                  placeholder="Main Church Auditorium"
                  required
                />
              </label>

              <label className="admin-events-full-width">
                Event description *
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  placeholder="Describe the event..."
                  rows={4}
                  required
                />
              </label>

              <label className="admin-events-full-width">
                Event image
                <span className="admin-events-upload-help">
                  Upload a new image, or leave empty to keep the existing
                  image when editing.
                </span>
                <span className="admin-events-file-input">
                  <Upload size={18} />
                  Choose image
                  <input
                    id="event-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      setImageFile(file);
                    }}
                  />
                </span>
              </label>

              {(imageFile || form.image) && (
                <div className="admin-events-image-preview">
                  <img
                    src={
                      imageFile
                        ? URL.createObjectURL(imageFile)
                        : form.image
                    }
                    alt="Event preview"
                  />
                  <div>
                    <strong>
                      {imageFile ? "New image preview" : "Current image"}
                    </strong>
                    {imageFile && (
                      <button
                        type="button"
                        onClick={() => {
                          setImageFile(null);
                          const input = document.getElementById(
                            "event-image-upload",
                          );
                          if (input) input.value = "";
                        }}
                      >
                        Remove new image
                      </button>
                    )}
                  </div>
                </div>
              )}

              <label className="admin-events-featured-toggle">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(event) =>
                    updateField("featured", event.target.checked)
                  }
                />
                <span>
                  <strong>Featured event</strong>
                  <small>Highlight this event on the public page.</small>
                </span>
              </label>
            </div>

            <button
              className="admin-events-submit"
              type="submit"
              disabled={saving || uploading}
            >
              {saving ? (
                "Saving event..."
              ) : editingId !== null ? (
                <>
                  <Pencil size={17} />
                  Save Changes
                </>
              ) : (
                <>
                  <Plus size={18} />
                  Add Event
                </>
              )}
            </button>
          </form>
        </section>

        <section className="admin-events-list-section">
          <div className="admin-events-section-title">
            <div>
              <span>YOUR CONTENT</span>
              <h2>All Events ({filteredEvents.length})</h2>
            </div>
          </div>

          <div className="admin-events-toolbar">
            <label className="admin-events-search">
              <Search size={18} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search events..."
              />
            </label>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">All categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="admin-events-status">Loading events...</p>
          ) : filteredEvents.length === 0 ? (
            <div className="admin-events-empty">
              <CalendarDays size={34} />
              <h3>No events found</h3>
              <p>Add an event or change your search filters.</p>
            </div>
          ) : (
            <div className="admin-events-table-wrap">
              <table className="admin-events-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Date & time</th>
                    <th>Category</th>
                    <th>Featured</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredEvents.map((event) => (
                    <tr key={event.id}>
                      <td>
                        <div className="admin-events-table-event">
                          {event.image ? (
                            <img src={event.image} alt="" />
                          ) : (
                            <div className="admin-events-no-image">
                              <CalendarDays size={20} />
                            </div>
                          )}

                          <div>
                            <strong>{event.title}</strong>
                            <span>
                              <MapPin size={13} />
                              {event.location}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="admin-events-date">
                          {formatDate(event.event_date)}
                        </span>
                        <span className="admin-events-time">
                          <Clock3 size={13} />
                          {event.time}
                        </span>
                      </td>

                      <td>
                        <span className="admin-events-category">
                          {event.category}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className={`admin-events-featured-button ${
                            event.featured ? "is-featured" : ""
                          }`}
                          onClick={() => toggleFeatured(event)}
                          title="Toggle featured status"
                        >
                          <Star size={16} />
                          {event.featured ? "Yes" : "No"}
                        </button>
                      </td>

                      <td>
                        <div className="admin-events-actions">
                          <button
                            type="button"
                            className="admin-events-edit"
                            onClick={() => startEdit(event)}
                            aria-label={`Edit ${event.title}`}
                            title="Edit event"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            className="admin-events-delete"
                            onClick={() => deleteEvent(event)}
                            aria-label={`Delete ${event.title}`}
                            title="Delete event"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
