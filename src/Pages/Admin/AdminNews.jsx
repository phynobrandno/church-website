
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Newspaper,
  Upload,
  Star,
  RefreshCw,
  Image as ImageIcon,
} from "lucide-react";
import { supabase } from "../../supabaseClient";
import AdminHeader from "../../Components/AdminHeader.jsx";
import "./AdminNews.css";

const CATEGORIES = [
  "Church News",
  "Events",
  "Community",
  "Faith & Inspiration",
];

const EMPTY_FORM = {
  title: "",
  category: "Church News",
  excerpt: "",
  author: "Church Communications Team",
  date: new Date().toISOString().slice(0, 10),
  read_time: "3 min read",
  image: "",
  content: "",
  featured: false,
};

function mapArticle(row) {
  return {
    ...row,
    featured: Boolean(row.featured),
  };
}

export default function AdminNews() {
  const [articles, setArticles] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error: fetchError } = await supabase
      .from("news_articles")
      .select("*")
      .order("date", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
      setArticles([]);
    } else {
      setArticles((data || []).map(mapArticle));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  function updateField(event) {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setImageFile(null);
    setError("");
  }

  function editArticle(article) {
    setEditingId(article.id);
    setImageFile(null);

    setForm({
      title: article.title || "",
      category: article.category || "Church News",
      excerpt: article.excerpt || "",
      author: article.author || "Church Communications Team",
      date: article.date
        ? String(article.date).slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      read_time: article.read_time || "3 min read",
      image: article.image || "",
      content: Array.isArray(article.content)
        ? article.content.join("\n\n")
        : article.content || "",
      featured: Boolean(article.featured),
    });

    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function uploadImage(file) {
    if (!file) return form.image || null;

    if (!file.type.startsWith("image/")) {
      throw new Error("Please select a valid image file.");
    }

    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("news-images")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from("news-images")
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const imageUrl = await uploadImage(imageFile);

      const content = form.content
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);

      const payload = {
        title: form.title.trim(),
        category: form.category,
        excerpt: form.excerpt.trim(),
        author: form.author.trim(),
        date: form.date,
        read_time: form.read_time.trim() || "3 min read",
        image: imageUrl,
        content,
        featured: form.featured,
      };

      if (!payload.title || !payload.excerpt || content.length === 0) {
        throw new Error(
          "Enter a title, short summary, and full article content."
        );
      }

      if (!payload.image) {
        throw new Error("Please upload a news image.");
      }

      if (payload.featured) {
        const { error: featuredError } = await supabase
          .from("news_articles")
          .update({ featured: false })
          .neq("id", editingId ?? -1);

        if (featuredError) throw featuredError;
      }

      if (editingId !== null) {
        const { error: updateError } = await supabase
          .from("news_articles")
          .update(payload)
          .eq("id", editingId);

        if (updateError) throw updateError;

        setSuccess("News article updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("news_articles")
          .insert([payload]);

        if (insertError) throw insertError;

        setSuccess("News article published successfully.");
      }

      resetForm();
      await loadArticles();
    } catch (submitError) {
      setError(submitError.message || "Unable to save the news article.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteArticle(article) {
    const confirmed = window.confirm(
      `Delete "${article.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase
      .from("news_articles")
      .delete()
      .eq("id", article.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setSuccess("News article deleted successfully.");

    if (editingId === article.id) resetForm();

    await loadArticles();
  }

  async function toggleFeatured(article) {
    setError("");
    setSuccess("");

    if (!article.featured) {
      const { error: clearError } = await supabase
        .from("news_articles")
        .update({ featured: false })
        .neq("id", article.id);

      if (clearError) {
        setError(clearError.message);
        return;
      }
    }

    const { error: updateError } = await supabase
      .from("news_articles")
      .update({ featured: !article.featured })
      .eq("id", article.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setSuccess(
      article.featured
        ? "Featured story removed."
        : "Featured story updated."
    );

    await loadArticles();
  }

  const filteredArticles = articles.filter((article) => {
    const query = search.trim().toLowerCase();

    return (
      !query ||
      [article.title, article.category, article.excerpt, article.author]
        .some((value) => String(value || "").toLowerCase().includes(query))
    );
  });

  return (
    <div className="admin-news-page">
      <AdminHeader />

      <main className="admin-news-main">
        <div className="admin-news-heading">
          <div>
            <span className="admin-news-eyebrow">
              GRACE LOVE INTERNATIONAL MINISTRIES
            </span>
            <h1>News Management</h1>
            <p>Create and manage the stories displayed on your public News page.</p>
          </div>

          <button
            type="button"
            className="admin-news-refresh"
            onClick={loadArticles}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        <div className="admin-news-stats">
          <div className="admin-news-stat">
            <Newspaper size={22} />
            <div>
              <strong>{articles.length}</strong>
              <span>Total articles</span>
            </div>
          </div>

          <div className="admin-news-stat">
            <Star size={22} />
            <div>
              <strong>{articles.filter((item) => item.featured).length}</strong>
              <span>Featured stories</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="admin-news-message admin-news-error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="admin-news-message admin-news-success" role="status">
            {success}
          </div>
        )}

        <section className="admin-news-editor">
          <div className="admin-news-section-heading">
            <div>
              <span>ARTICLE EDITOR</span>
              <h2>{editingId !== null ? "Edit Article" : "Create News Article"}</h2>
            </div>

            {editingId !== null && (
              <button
                type="button"
                className="admin-news-cancel"
                onClick={resetForm}
              >
                <X size={17} />
                Cancel editing
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="admin-news-form-grid">
              <label className="admin-news-field admin-news-full">
                Article title *
                <input
                  name="title"
                  value={form.title}
                  onChange={updateField}
                  placeholder="Enter the news headline"
                  required
                />
              </label>

              <label className="admin-news-field">
                Category *
                <select
                  name="category"
                  value={form.category}
                  onChange={updateField}
                  required
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-news-field">
                Publication date *
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={updateField}
                  required
                />
              </label>

              <label className="admin-news-field">
                Author
                <input
                  name="author"
                  value={form.author}
                  onChange={updateField}
                  placeholder="Church Communications Team"
                />
              </label>

              <label className="admin-news-field">
                Reading time
                <input
                  name="read_time"
                  value={form.read_time}
                  onChange={updateField}
                  placeholder="3 min read"
                />
              </label>

              <label className="admin-news-field admin-news-full">
                Short summary *
                <textarea
                  name="excerpt"
                  value={form.excerpt}
                  onChange={updateField}
                  rows={3}
                  placeholder="Write a short introduction for the news card..."
                  required
                />
              </label>

              <label className="admin-news-field admin-news-full">
                Full article *
                <textarea
                  name="content"
                  value={form.content}
                  onChange={updateField}
                  rows={8}
                  placeholder={"Write the full article here.\n\nLeave a blank line between paragraphs."}
                  required
                />
                <small>Leave a blank line between paragraphs.</small>
              </label>

              <div className="admin-news-field admin-news-full">
                <span className="admin-news-label">News image *</span>

                <label className="admin-news-upload">
                  {imageFile ? (
                    <img
                      src={URL.createObjectURL(imageFile)}
                      alt="Selected news preview"
                    />
                  ) : form.image ? (
                    <img src={form.image} alt="Current news" />
                  ) : (
                    <span className="admin-news-upload-placeholder">
                      <ImageIcon size={30} />
                      <span>Choose a news image</span>
                      <small>JPG, PNG, WebP or other supported image</small>
                    </span>
                  )}

                  <span className="admin-news-upload-action">
                    <Upload size={17} />
                    {imageFile || form.image ? "Change image" : "Upload image"}
                  </span>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) =>
                      setImageFile(event.target.files?.[0] || null)
                    }
                  />
                </label>
              </div>

              <label className="admin-news-feature-toggle admin-news-full">
                <input
                  type="checkbox"
                  name="featured"
                  checked={form.featured}
                  onChange={updateField}
                />
                <span>
                  <strong>Feature this story</strong>
                  <small>Show this article in the Featured Story section.</small>
                </span>
              </label>
            </div>

            <div className="admin-news-form-actions">
              <button
                type="button"
                className="admin-news-secondary"
                onClick={resetForm}
              >
                Clear form
              </button>

              <button
                type="submit"
                className="admin-news-primary"
                disabled={saving}
              >
                {saving ? "Saving..." : editingId !== null ? "Save Changes" : "Publish Article"}
                <Plus size={18} />
              </button>
            </div>
          </form>
        </section>

        <section className="admin-news-list-section">
          <div className="admin-news-section-heading">
            <div>
              <span>YOUR CONTENT</span>
              <h2>Published News</h2>
            </div>

            <label className="admin-news-search">
              <Search size={17} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search articles..."
              />
            </label>
          </div>

          {loading ? (
            <div className="admin-news-empty">Loading articles...</div>
          ) : filteredArticles.length === 0 ? (
            <div className="admin-news-empty">
              <Newspaper size={35} />
              <h3>No news articles found</h3>
              <p>Create your first article using the editor above.</p>
            </div>
          ) : (
            <div className="admin-news-table-wrap">
              <table className="admin-news-table">
                <thead>
                  <tr>
                    <th>Article</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Featured</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredArticles.map((article) => (
                    <tr key={article.id}>
                      <td>
                        <div className="admin-news-table-article">
                          <img
                            src={article.image || ""}
                            alt=""
                          />
                          <div>
                            <strong>{article.title}</strong>
                            <small>{article.author}</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="admin-news-category">
                          {article.category}
                        </span>
                      </td>

                      <td>{article.date || "—"}</td>

                      <td>
                        <button
                          type="button"
                          className={`admin-news-featured-button ${article.featured ? "is-featured" : ""}`}
                          onClick={() => toggleFeatured(article)}
                          title={article.featured ? "Remove featured status" : "Feature article"}
                        >
                          <Star size={17} />
                          {article.featured ? "Featured" : "Set featured"}
                        </button>
                      </td>

                      <td>
                        <div className="admin-news-row-actions">
                          <button
                            type="button"
                            className="admin-news-edit-button"
                            onClick={() => editArticle(article)}
                            aria-label={`Edit ${article.title}`}
                            title="Edit article"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            type="button"
                            className="admin-news-delete-button"
                            onClick={() => deleteArticle(article)}
                            aria-label={`Delete ${article.title}`}
                            title="Delete article"
                          >
                            <Trash2 size={17} />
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
