
import { useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  Star,
  Upload,
  Video,
  BookOpen,
  CalendarDays,
  AlertCircle,
  Film,
} from "lucide-react";

import { supabase } from "../../supabaseClient";
import AdminHeader from "../../Components/AdminHeader.jsx";
import "./AdminSermon.css";
const IMAGE_BUCKET = "sermon-images";
const VIDEO_BUCKET = "sermon-videos";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

const emptyForm = {
  title: "",
  speaker: "",
  date: new Date().toISOString().slice(0, 10),
  duration: "",
  category: "Faith",
  scripture: "",
  description: "",
  image: "",
  video_url: "",
  featured: false,
};

const categories = [
  "Faith",
  "Prayer",
  "Worship",
  "Salvation",
  "Leadership",
  "Christian Living",
  "Other",
];

function makeFilePath(file) {
  const extension = file.name.split(".").pop()?.toLowerCase() || "bin";
  return `sermons/${crypto.randomUUID()}.${extension}`;
}

export default function AdminSermon() {
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const [sermons, setSermons] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [videoPreview, setVideoPreview] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    fetchSermons();
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  useEffect(() => {
    return () => {
      if (videoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(videoPreview);
      }
    };
  }, [videoPreview]);

  async function fetchSermons() {
    setLoading(true);
    setError("");

    const { data, error: fetchError } = await supabase
      .from("sermons")
      .select("*")
      .order("date", { ascending: false });

    if (fetchError) {
      setError(`Could not load sermons: ${fetchError.message}`);
    } else {
      setSermons(data || []);
    }

    setLoading(false);
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function clearFileInputs() {
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (videoInputRef.current) videoInputRef.current.value = "";
  }

  function resetMediaSelections() {
    setSelectedImage(null);
    setSelectedVideo(null);
    setImagePreview("");
    setVideoPreview("");
    clearFileInputs();
  }

  function openNewForm() {
    setForm({ ...emptyForm });
    setEditingId(null);
    resetMediaSelections();
    setError("");
    setSuccess("");
    setFormOpen(true);
  }

  function openEditForm(sermon) {
    setForm({
      title: sermon.title || "",
      speaker: sermon.speaker || "",
      date: sermon.date || new Date().toISOString().slice(0, 10),
      duration: sermon.duration || "",
      category: sermon.category || "Faith",
      scripture: sermon.scripture || "",
      description: sermon.description || "",
      image: sermon.image || "",
      video_url: sermon.video_url || "",
      featured: Boolean(sermon.featured),
    });

    setEditingId(sermon.id);
    resetMediaSelections();
    setImagePreview(sermon.image || "");
    setVideoPreview(sermon.video_url || "");
    setError("");
    setSuccess("");
    setFormOpen(true);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    resetMediaSelections();
    setError("");
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Your image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function handleVideoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    if (!file.type.startsWith("video/")) {
      setError("Please choose a video file.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_VIDEO_SIZE) {
      setError("Your video must be 50 MB or smaller.");
      event.target.value = "";
      return;
    }

    setSelectedVideo(file);
    setVideoPreview(URL.createObjectURL(file));
  }

  async function uploadFile(bucket, file) {
    const filePath = makeFilePath(file);

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      throw new Error(`Upload failed: ${uploadError.message}`);
    }

    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (
      !form.title.trim() ||
      !form.speaker.trim() ||
      !form.scripture.trim()
    ) {
      setError("Please enter the sermon title, speaker, and scripture.");
      return;
    }

    setSaving(true);

    try {
      let imageUrl = form.image;
      let videoUrl = form.video_url;

      // Upload newly selected media before saving the sermon.
      if (selectedImage) {
        imageUrl = await uploadFile(IMAGE_BUCKET, selectedImage);
      }

      if (selectedVideo) {
        videoUrl = await uploadFile(VIDEO_BUCKET, selectedVideo);
      }

      const sermonData = {
        title: form.title.trim(),
        speaker: form.speaker.trim(),
        date: form.date,
        duration: form.duration.trim(),
        category: form.category,
        scripture: form.scripture.trim(),
        description: form.description.trim(),
        image: imageUrl,
        video_url: videoUrl,
        featured: form.featured,
      };

      if (form.featured) {
        let featureQuery = supabase
          .from("sermons")
          .update({ featured: false })
          .eq("featured", true);

        if (editingId !== null) {
          featureQuery = featureQuery.neq("id", editingId);
        }

        const { error: featureError } = await featureQuery;

        if (featureError) {
          throw new Error(
            `Could not update featured sermon: ${featureError.message}`
          );
        }
      }

      if (editingId !== null) {
        const { error: updateError } = await supabase
          .from("sermons")
          .update(sermonData)
          .eq("id", editingId);

        if (updateError) throw new Error(updateError.message);

        setSuccess("Sermon updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("sermons")
          .insert([sermonData]);

        if (insertError) throw new Error(insertError.message);

        setSuccess("Sermon published successfully.");
      }

      closeForm();
      await fetchSermons();
    } catch (submitError) {
      setError(submitError.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSermon(sermon) {
    const confirmed = window.confirm(
      `Delete "${sermon.title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(sermon.id);
    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase
      .from("sermons")
      .delete()
      .eq("id", sermon.id);

    if (deleteError) {
      setError(`Could not delete sermon: ${deleteError.message}`);
    } else {
      setSermons((current) =>
        current.filter((item) => item.id !== sermon.id)
      );
      setSuccess("Sermon deleted successfully.");

      if (editingId === sermon.id) closeForm();
    }

    setDeletingId(null);
  }

  const filteredSermons = sermons.filter((sermon) => {
    const searchText = [
      sermon.title,
      sermon.speaker,
      sermon.scripture,
      sermon.category,
    ]
      .join(" ")
      .toLowerCase();

    return (
      searchText.includes(search.toLowerCase()) &&
      (categoryFilter === "All" || sermon.category === categoryFilter)
    );
  });

  return (
    <div className="admin-sermons-page">
      <AdminHeader />

      <main className="admin-sermons-container">
        <section className="admin-sermons-heading">
          <div>
            <span className="admin-sermons-eyebrow">CONTENT MANAGEMENT</span>
            <h1>Manage Sermons</h1>
            <p>Upload sermon artwork and video messages for your congregation.</p>
          </div>

          <button
            type="button"
            className="admin-sermons-primary-btn"
            onClick={openNewForm}
          >
            <Plus size={18} />
            Add Sermon
          </button>
        </section>

        {error && (
          <div className="admin-sermons-alert admin-sermons-alert-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss error">
              <X size={18} />
            </button>
          </div>
        )}

        {success && (
          <div className="admin-sermons-alert admin-sermons-alert-success" role="status">
            <span>{success}</span>
            <button type="button" onClick={() => setSuccess("")} aria-label="Dismiss message">
              <X size={18} />
            </button>
          </div>
        )}

        {formOpen && (
          <section className="admin-sermons-form-card">
            <div className="admin-sermons-form-heading">
              <div>
                <span className="admin-sermons-eyebrow">
                  {editingId !== null ? "EDIT CONTENT" : "NEW CONTENT"}
                </span>
                <h2>{editingId !== null ? "Edit Sermon" : "Add a Sermon"}</h2>
              </div>

              <button
                type="button"
                className="admin-sermons-icon-btn"
                onClick={closeForm}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-sermons-form-grid">
                <label className="admin-sermons-field">
                  Sermon title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    placeholder="Enter sermon title"
                    required
                  />
                </label>

                <label className="admin-sermons-field">
                  Speaker *
                  <input
                    name="speaker"
                    value={form.speaker}
                    onChange={updateField}
                    placeholder="Pastor's name"
                    required
                  />
                </label>

                <label className="admin-sermons-field">
                  Date *
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={updateField}
                    required
                  />
                </label>

                <label className="admin-sermons-field">
                  Duration
                  <input
                    name="duration"
                    value={form.duration}
                    onChange={updateField}
                    placeholder="e.g. 42 min"
                  />
                </label>

                <label className="admin-sermons-field">
                  Category
                  <select
                    name="category"
                    value={form.category}
                    onChange={updateField}
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="admin-sermons-field">
                  Scripture *
                  <input
                    name="scripture"
                    value={form.scripture}
                    onChange={updateField}
                    placeholder="e.g. John 3:16"
                    required
                  />
                </label>

                <label className="admin-sermons-field admin-sermons-field-full">
                  Sermon description
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    placeholder="Write a short sermon description..."
                    rows={4}
                  />
                </label>

                <div className="admin-sermons-field admin-sermons-field-full">
                  <span className="admin-sermons-label">Sermon image</span>

                  <div className="admin-sermons-upload-layout">
                    <div className="admin-sermons-image-preview">
                      {imagePreview ? (
                        <img src={imagePreview} alt="Sermon preview" />
                      ) : (
                        <div className="admin-sermons-upload-placeholder">
                          <ImagePlus size={34} />
                          <span>Image preview</span>
                        </div>
                      )}
                    </div>

                    <div className="admin-sermons-upload-details">
                      <p className="admin-sermons-upload-title">
                        Upload sermon artwork
                      </p>
                      <p className="admin-sermons-upload-hint">
                        Select an image from your computer. Maximum 5 MB.
                      </p>

                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        id="sermon-image-file"
                        className="admin-sermons-hidden-input"
                        onChange={handleImageChange}
                      />

                      <label
                        htmlFor="sermon-image-file"
                        className="admin-sermons-upload-btn"
                      >
                        <Upload size={17} />
                        Choose image
                      </label>

                      {selectedImage && (
                        <p className="admin-sermons-existing-image">
                          Selected: {selectedImage.name}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="admin-sermons-field admin-sermons-field-full">
                  <span className="admin-sermons-label">
                    <Video size={17} />
                    Sermon video
                  </span>

                  <div className="admin-sermons-video-upload">
                    {videoPreview ? (
                      <video
                        className="admin-sermons-video-preview"
                        src={videoPreview}
                        controls
                        preload="metadata"
                      >
                        Your browser does not support video playback.
                      </video>
                    ) : (
                      <div className="admin-sermons-video-placeholder">
                        <Film size={38} />
                        <span>Your video preview will appear here</span>
                      </div>
                    )}

                    <div className="admin-sermons-upload-details">
                      <p className="admin-sermons-upload-title">
                        Upload a sermon video
                      </p>
                      <p className="admin-sermons-upload-hint">
                        Choose a video from your computer. Maximum 50 MB.
                      </p>

                      <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/*"
                        id="sermon-video-file"
                        className="admin-sermons-hidden-input"
                        onChange={handleVideoChange}
                      />

                      <label
                        htmlFor="sermon-video-file"
                        className="admin-sermons-upload-btn"
                      >
                        <Upload size={17} />
                        {selectedVideo ? "Choose another video" : "Choose video"}
                      </label>

                      {selectedVideo && (
                        <div className="admin-sermons-selected-file">
                          <span>{selectedVideo.name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedVideo(null);
                              setVideoPreview(form.video_url || "");
                              if (videoInputRef.current) {
                                videoInputRef.current.value = "";
                              }
                            }}
                          >
                            Remove selection
                          </button>
                        </div>
                      )}

                      {!selectedVideo && form.video_url && (
                        <p className="admin-sermons-existing-image">
                          Current video will be kept unless you choose another.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <label className="admin-sermons-featured-toggle admin-sermons-field-full">
                  <input
                    type="checkbox"
                    name="featured"
                    checked={form.featured}
                    onChange={updateField}
                  />
                  <span>
                    <Star size={17} />
                    Feature this sermon on the public Sermons page
                  </span>
                </label>
              </div>

              <div className="admin-sermons-form-actions">
                <button
                  type="button"
                  className="admin-sermons-secondary-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-sermons-primary-btn"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <LoaderCircle className="admin-sermons-spin" size={18} />
                      Uploading and saving...
                    </>
                  ) : editingId !== null ? (
                    "Save Changes"
                  ) : (
                    "Publish Sermon"
                  )}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="admin-sermons-list-section">
          <div className="admin-sermons-list-heading">
            <div>
              <h2>Your Sermons</h2>
              <p>
                {sermons.length} sermon{sermons.length === 1 ? "" : "s"} in your library
              </p>
            </div>
          </div>

          <div className="admin-sermons-filters">
            <label className="admin-sermons-search">
              <Search size={18} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search sermons..."
                aria-label="Search sermons"
              />
            </label>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="admin-sermons-empty">
              <LoaderCircle className="admin-sermons-spin" size={28} />
              <p>Loading sermons...</p>
            </div>
          ) : filteredSermons.length === 0 ? (
            <div className="admin-sermons-empty">
              <BookOpen size={34} />
              <h3>No sermons found</h3>
              <p>Try another search or add your first sermon.</p>
            </div>
          ) : (
            <div className="admin-sermons-grid">
              {filteredSermons.map((sermon) => (
                <article className="admin-sermons-card" key={sermon.id}>
                  <div className="admin-sermons-card-image">
                    {sermon.image ? (
                      <img
                        src={sermon.image}
                        alt={sermon.title}
                        loading="lazy"
                      />
                    ) : (
                      <div className="admin-sermons-card-no-image">
                        <ImagePlus size={30} />
                        <span>No image uploaded</span>
                      </div>
                    )}

                    {sermon.featured && (
                      <span className="admin-sermons-featured-badge">
                        <Star size={13} fill="currentColor" />
                        Featured
                      </span>
                    )}
                  </div>

                  <div className="admin-sermons-card-content">
                    <span className="admin-sermons-category">
                      {sermon.category}
                    </span>

                    <h3>{sermon.title}</h3>
                    <p className="admin-sermons-speaker">{sermon.speaker}</p>

                    <div className="admin-sermons-card-meta">
                      <span>
                        <CalendarDays size={14} />
                        {sermon.date || "No date"}
                      </span>
                      <span>{sermon.scripture}</span>
                    </div>

                    {sermon.video_url && (
                      <p className="admin-sermons-video-available">
                        <Video size={15} />
                        Video uploaded
                      </p>
                    )}

                    <div className="admin-sermons-card-actions">
                      <button
                        type="button"
                        className="admin-sermons-edit-btn"
                        onClick={() => openEditForm(sermon)}
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      <button
                        type="button"
                        className="admin-sermons-delete-btn"
                        onClick={() => deleteSermon(sermon)}
                        disabled={deletingId === sermon.id}
                      >
                        {deletingId === sermon.id ? (
                          <LoaderCircle className="admin-sermons-spin" size={15} />
                        ) : (
                          <Trash2 size={15} />
                        )}
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
