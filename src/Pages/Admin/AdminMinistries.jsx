import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";
import AdminHeader from "../../Components/AdminHeader.jsx";
import "./AdminMinistries.css";

const BUCKET = "ministry-media";

const blank = {
  title: "",
  category: "",
  icon: "",
  color: "#c6a75e",
  description: "",
  sort_order: 0,
  image: "",
  media_path: "",
  media_type: "image",
  mentor: {},
  overseer: {},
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

function normalizeMinistry(record) {
  if (!record) return null;

  return {
    ...blank,
    ...record,
    mentor: parseLeader(record.mentor),
    overseer: parseLeader(record.overseer),
  };
}

function publicUrl(path) {
  if (!path) return "";

  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export default function AdminMinistries() {
  const [items, setItems] = useState([]);
  const [currentId, setCurrentId] = useState("");
  const [form, setForm] = useState({ ...blank });
  const [mentor, setMentor] = useState({ ...emptyLeader });
  const [overseer, setOverseer] = useState({ ...emptyLeader });

  const [mediaFile, setMediaFile] = useState(null);
  const [mentorFile, setMentorFile] = useState(null);
  const [overseerFile, setOverseerFile] = useState(null);

  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const { data, error: loadError } = await supabase
        .from("ministries")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("id", { ascending: true });

      if (loadError) throw loadError;

      const records = (data || []).map(normalizeMinistry);
      setItems(records);

      if (currentId) {
        const selected = records.find(
          (item) => String(item.id) === String(currentId)
        );

        if (selected) {
          setForm({ ...selected });
          setMentor(parseLeader(selected.mentor));
          setOverseer(parseLeader(selected.overseer));
        }
      }

      setError("");
    } catch (err) {
      setError(err.message || "Could not load ministries.");
    } finally {
      setLoading(false);
    }
  }, [currentId]);

  useEffect(() => {
    let active = true;

    async function init() {
      const { data, error: authError } = await supabase.auth.getSession();

      if (!active) return;

      if (authError) {
        setError(authError.message);
        setLoading(false);
        return;
      }

      const session = data?.session;
      setAuthenticated(Boolean(session));

      if (!session) {
        setLoading(false);
        return;
      }

      await load();
    }

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      setAuthenticated(Boolean(session));

      if (session) {
        load();
      } else {
        setItems([]);
        setCurrentId("");
        setForm({ ...blank });
        setMentor({ ...emptyLeader });
        setOverseer({ ...emptyLeader });
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [load]);

  function notify(text) {
    setError("");
    setMessage(text);
  }

  function chooseMinistry(id) {
    setCurrentId(id);

    const record = items.find(
      (item) => String(item.id) === String(id)
    );

    if (!record) {
      setForm({ ...blank });
      setMentor({ ...emptyLeader });
      setOverseer({ ...emptyLeader });
    } else {
      const normalized = normalizeMinistry(record);

      setForm({ ...normalized });
      setMentor(parseLeader(normalized.mentor));
      setOverseer(parseLeader(normalized.overseer));
    }

    setMediaFile(null);
    setMentorFile(null);
    setOverseerFile(null);
    setError("");
    setMessage("");
  }

  function newMinistry() {
    setCurrentId("");
    setForm({ ...blank });
    setMentor({ ...emptyLeader });
    setOverseer({ ...emptyLeader });
    setMediaFile(null);
    setMentorFile(null);
    setOverseerFile(null);
    setError("");
    setMessage("");
  }

  async function upload(file, folder) {
    if (!file) return "";

    const allowed =
      file.type.startsWith("image/") ||
      file.type.startsWith("video/");

    if (!allowed) {
      throw new Error("Choose an image or video file.");
    }

    if (file.size > 100 * 1024 * 1024) {
      throw new Error("Files must be 100 MB or smaller.");
    }

    const extension =
      file.name.split(".").pop().replace(/[^a-zA-Z0-9]/g, "") || "bin";

    const path = `${folder}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, {
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) throw uploadError;

    return path;
  }

  async function saveDetails(event) {
    event.preventDefault();
    setSaving("details");
    setError("");
    setMessage("");

    try {
      if (!form.title.trim()) {
        throw new Error("Enter a ministry title.");
      }

      const payload = {
        title: form.title.trim(),
        category: (form.category || "").trim(),
        icon: (form.icon || "").trim(),
        color: form.color || "#c6a75e",
        description: (form.description || "").trim(),
        sort_order: Number(form.sort_order) || 0,
        updated_at: new Date().toISOString(),
      };

      const result = currentId
        ? await supabase
            .from("ministries")
            .update(payload)
            .eq("id", currentId)
            .select("*")
            .single()
        : await supabase
            .from("ministries")
            .insert(payload)
            .select("*")
            .single();

      if (result.error) throw result.error;

      const record = normalizeMinistry(result.data);

      setCurrentId(String(record.id));
      setForm({ ...record });
      setMentor(parseLeader(record.mentor));
      setOverseer(parseLeader(record.overseer));

      await load();
      notify("Ministry details saved successfully.");
    } catch (err) {
      setError(err.message || "Could not save ministry details.");
    } finally {
      setSaving("");
    }
  }

  async function saveMedia(event) {
    event.preventDefault();

    if (!currentId) {
      setError("Save Ministry Details first.");
      return;
    }

    if (!mediaFile) {
      setError("Choose an image or video to upload.");
      return;
    }

    setSaving("media");
    setError("");
    setMessage("");

    try {
      const path = await upload(mediaFile, `ministry-${currentId}`);
      const url = publicUrl(path);
      const type = mediaFile.type.startsWith("video/") ? "video" : "image";

      const { data, error: updateError } = await supabase
        .from("ministries")
        .update({
          image: url,
          media_path: path,
          media_type: type,
          updated_at: new Date().toISOString(),
        })
        .eq("id", currentId)
        .select("*")
        .single();

      if (updateError) throw updateError;

      const record = normalizeMinistry(data);

      setForm({ ...record });
      setItems((old) =>
        old.map((item) =>
          String(item.id) === String(currentId) ? record : item
        )
      );

      setMediaFile(null);
      notify("Ministry media saved successfully.");
    } catch (err) {
      setError(err.message || "Could not upload media.");
    } finally {
      setSaving("");
    }
  }

  async function saveLeader(type, event) {
    event.preventDefault();

    if (!currentId) {
      setError("Save the ministry details before adding a leader.");
      return;
    }

    setSaving(type);
    setError("");
    setMessage("");

    try {
      const leader = type === "mentor" ? mentor : overseer;
      const file = type === "mentor" ? mentorFile : overseerFile;

      if (
        !leader.name.trim() &&
        !leader.title.trim() &&
        !leader.bio.trim() &&
        !leader.responsibility.trim() &&
        !leader.image &&
        !file
      ) {
        throw new Error(
          `Enter some ${type} information, or use the delete button to clear the saved leader.`
        );
      }

      let image = leader.image || "";

      if (file) {
        const path = await upload(file, `${type}-${currentId}`);
        image = publicUrl(path);
      }

      const savedLeader = {
        name: (leader.name || "").trim(),
        title: (leader.title || "").trim(),
        image,
        bio: (leader.bio || "").trim(),
        responsibility: (leader.responsibility || "").trim(),
      };

      const { data, error: updateError } = await supabase
        .from("ministries")
        .update({
          [type]: savedLeader,
          updated_at: new Date().toISOString(),
        })
        .eq("id", currentId)
        .select("*")
        .single();

      if (updateError) throw updateError;

      const record = normalizeMinistry(data);

      setItems((old) =>
        old.map((item) =>
          String(item.id) === String(currentId) ? record : item
        )
      );

      setForm({ ...record });
      setMentor(parseLeader(record.mentor));
      setOverseer(parseLeader(record.overseer));
      setMentorFile(null);
      setOverseerFile(null);

      notify(
        `${type === "mentor" ? "Mentor" : "Overseer"} information saved successfully.`
      );
    } catch (err) {
      setError(
        err.message ||
          `Could not save ${type}. Check the database permissions.`
      );
    } finally {
      setSaving("");
    }
  }

  async function deleteLeader(type) {
    if (!currentId) {
      setError("Select a ministry first.");
      return;
    }

    const label = type === "mentor" ? "mentor" : "overseer";
    const leader = type === "mentor" ? mentor : overseer;

    const hasInformation = Boolean(
      leader.name ||
        leader.title ||
        leader.image ||
        leader.bio ||
        leader.responsibility
    );

    if (!hasInformation) {
      setError(`There is no saved ${label} information to delete.`);
      return;
    }

    if (
      !window.confirm(
        `Delete the ${label} information for "${form.title}"? This will not delete the ministry itself.`
      )
    ) {
      return;
    }

    setSaving(`delete-${type}`);
    setError("");
    setMessage("");

    try {
      const { data, error: updateError } = await supabase
        .from("ministries")
        .update({
          [type]: { ...emptyLeader },
          updated_at: new Date().toISOString(),
        })
        .eq("id", currentId)
        .select("*")
        .single();

      if (updateError) throw updateError;

      const record = normalizeMinistry(data);

      setItems((old) =>
        old.map((item) =>
          String(item.id) === String(currentId) ? record : item
        )
      );

      setForm({ ...record });

      if (type === "mentor") {
        setMentor({ ...emptyLeader });
        setMentorFile(null);
      } else {
        setOverseer({ ...emptyLeader });
        setOverseerFile(null);
      }

      notify(`${label[0].toUpperCase()}${label.slice(1)} information deleted.`);
    } catch (err) {
      setError(
        err.message ||
          `Could not delete ${label} information. Check database permissions.`
      );
    } finally {
      setSaving("");
    }
  }

  async function deleteMinistry() {
    const record = items.find(
      (item) => String(item.id) === String(currentId)
    );

    if (!record) return;

    if (!window.confirm(`Delete "${record.title}" permanently?`)) return;

    setSaving("delete");
    setError("");
    setMessage("");

    try {
      const { error: deleteError } = await supabase
        .from("ministries")
        .delete()
        .eq("id", currentId);

      if (deleteError) throw deleteError;

      setItems((old) =>
        old.filter((item) => String(item.id) !== String(currentId))
      );

      newMinistry();
      notify("Ministry deleted.");
    } catch (err) {
      setError(err.message || "Could not delete ministry.");
    } finally {
      setSaving("");
    }
  }

  function updateLeader(type, field, value) {
    const setter = type === "mentor" ? setMentor : setOverseer;

    setter((old) => ({ ...old, [field]: value }));
  }

  function renderLeaderForm(type, value, file, setFile) {
    const label = type === "mentor" ? "Mentor" : "Overseer";
    const hasInformation = Boolean(
      value.name ||
        value.title ||
        value.image ||
        value.bio ||
        value.responsibility
    );

    return (
      <form
        className="am-form"
        onSubmit={(event) => saveLeader(type, event)}
      >
        <div className="am-leader-editor">
          <div className="am-leader-editor-heading">
            <div>
              <span className="am-eyebrow">
                {label.toUpperCase()} DETAILS
              </span>
              <h3>{label} Information</h3>
            </div>

            <span className="am-leader-status">
              {hasInformation ? "Information loaded" : "No saved details"}
            </span>
          </div>

          {value.image && !file && (
            <div className="am-existing-leader">
              <img
                className="am-leader-preview"
                src={value.image}
                alt={value.name || `${label} photo`}
              />
              <div>
                <strong>{value.name || label}</strong>
                <p>{value.title || label}</p>
                <small>Existing photo loaded from Supabase</small>
              </div>
            </div>
          )}

          <div className="am-form-grid">
            <Field label={`${label} name`}>
              <input
                value={value.name}
                onChange={(event) =>
                  updateLeader(type, "name", event.target.value)
                }
                placeholder={`Enter ${label.toLowerCase()}'s name`}
              />
            </Field>

            <Field label={`${label} title`}>
              <input
                value={value.title}
                onChange={(event) =>
                  updateLeader(type, "title", event.target.value)
                }
                placeholder={`${form.title || "Ministry"} ${label}`}
              />
            </Field>

            <Field label="Biography" full>
              <textarea
                rows={4}
                value={value.bio}
                onChange={(event) =>
                  updateLeader(type, "bio", event.target.value)
                }
                placeholder={`${label} biography`}
              />
            </Field>

            <Field label="Responsibilities" full>
              <textarea
                rows={4}
                value={value.responsibility}
                onChange={(event) =>
                  updateLeader(type, "responsibility", event.target.value)
                }
                placeholder="Describe this leader's responsibilities"
              />
            </Field>

            <Field label={`Change ${label.toLowerCase()} photo`} full>
              <input
                type="file"
                accept="image/*"
                onChange={(event) =>
                  setFile(event.target.files?.[0] || null)
                }
              />

              {file && (
                <p className="am-help-text">
                  New photo selected: {file.name}
                </p>
              )}

              {!file && !value.image && (
                <p className="am-help-text">
                  No photo has been saved for this leader.
                </p>
              )}
            </Field>
          </div>

          <div className="am-form-actions">
            <button
              className="am-button am-primary-button"
              type="submit"
              disabled={Boolean(saving)}
            >
              {saving === type ? "Saving..." : `Save ${label} Information`}
            </button>

            <button
              className="am-button am-delete-button"
              type="button"
              disabled={Boolean(saving) || !hasInformation}
              onClick={() => deleteLeader(type)}
            >
              {saving === `delete-${type}`
                ? "Deleting..."
                : `Delete ${label} Information`}
            </button>
          </div>
        </div>
      </form>
    );
  }

  if (!authenticated) {
    return (
      <div className="admin-ministries-page">
        <AdminHeader />
        <main className="admin-ministries-container">
          <section className="am-panel">
            <h1>Ministries Management</h1>
            <p>Please sign in to manage ministries.</p>
            {error && <p className="am-error">{error}</p>}
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="admin-ministries-page">
      <AdminHeader />

      <main className="admin-ministries-container">
        <header className="am-page-heading">
          <div>
            <span className="am-eyebrow">CONTENT MANAGEMENT</span>
            <h1>Ministries Management</h1>
            <p>Edit ministry details, media, mentors, and overseers.</p>
          </div>

          <div className="am-count-badge">
            <span>{items.length}</span>
            <small>Ministries</small>
          </div>
        </header>

        {error && (
          <div className="am-notice am-error" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="am-notice am-success" role="status">
            {message}
          </div>
        )}

        <section className="am-panel">
          <div className="am-section-heading">
            <div>
              <span className="am-eyebrow">SELECT RECORD</span>
              <h2>Choose a Ministry</h2>
            </div>

            <button
              type="button"
              className="am-button am-secondary-button"
              onClick={newMinistry}
            >
              + New Ministry
            </button>
          </div>

          <Field label="Existing ministries">
            <select
              value={currentId}
              onChange={(event) => chooseMinistry(event.target.value)}
            >
              <option value="">Create a new ministry...</option>
              {items.map((item) => (
                <option key={item.id} value={String(item.id)}>
                  {item.title}
                </option>
              ))}
            </select>
          </Field>

          {loading && <p>Loading saved ministries...</p>}

          {!loading && items.length === 0 && (
            <p>No ministries found. Create one using the form below.</p>
          )}
        </section>

        <section className="am-panel">
          <div className="am-section-heading">
            <div>
              <span className="am-eyebrow">SECTION 01</span>
              <h2>Ministry Details</h2>
            </div>
          </div>

          <form className="am-form" onSubmit={saveDetails}>
            <div className="am-form-grid">
              <Field label="Ministry title *">
                <input
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="Youth Ministry"
                />
              </Field>

              <Field label="Category">
                <input
                  value={form.category || ""}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                  placeholder="Youth"
                />
              </Field>

              <Field label="Icon name">
                <input
                  value={form.icon || ""}
                  onChange={(event) =>
                    setForm({ ...form, icon: event.target.value })
                  }
                  placeholder="users"
                />
              </Field>

              <Field label="Accent color">
                <input
                  type="color"
                  value={form.color || "#c6a75e"}
                  onChange={(event) =>
                    setForm({ ...form, color: event.target.value })
                  }
                />
              </Field>

              <Field label="Display order">
                <input
                  type="number"
                  value={form.sort_order ?? 0}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      sort_order: Number(event.target.value),
                    })
                  }
                />
              </Field>

              <Field label="Description" full>
                <textarea
                  rows={4}
                  value={form.description || ""}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Describe this ministry..."
                />
              </Field>
            </div>

            <button
              className="am-button am-primary-button"
              type="submit"
              disabled={Boolean(saving)}
            >
              {saving === "details" ? "Saving..." : "Save Ministry Details"}
            </button>
          </form>
        </section>

        <section className="am-panel">
          <div className="am-section-heading">
            <div>
              <span className="am-eyebrow">SECTION 02</span>
              <h2>Ministry Media</h2>
            </div>
          </div>

          <form className="am-form" onSubmit={saveMedia}>
            <Field label="Choose an image or video">
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                onChange={(event) =>
                  setMediaFile(event.target.files?.[0] || null)
                }
              />
              <small>Save Ministry Details first. Maximum 100 MB.</small>
            </Field>

            {mediaFile && (
              <p className="am-help-text">
                Selected: {mediaFile.name}
              </p>
            )}

            {!mediaFile && form.image && (
              <p className="am-help-text">
                Current media is saved. Select another file to replace it.
              </p>
            )}

            <button
              className="am-button am-primary-button"
              type="submit"
              disabled={Boolean(saving)}
            >
              {saving === "media" ? "Uploading..." : "Save Ministry Media"}
            </button>
          </form>
        </section>

        <section className="am-panel am-leadership-panel">
          <div className="am-section-heading">
            <div>
              <span className="am-eyebrow">SECTION 03</span>
              <h2>Mentor</h2>
              <p>Add, edit, save, or delete this ministry's mentor.</p>
            </div>
          </div>

          {!currentId ? (
            <p className="am-help-text">
              Save the ministry details first, or select an existing ministry above.
            </p>
          ) : (
            renderLeaderForm("mentor", mentor, mentorFile, setMentorFile)
          )}
        </section>

        <section className="am-panel am-leadership-panel">
          <div className="am-section-heading">
            <div>
              <span className="am-eyebrow">SECTION 04</span>
              <h2>Overseer</h2>
              <p>Add, edit, save, or delete this ministry's overseer.</p>
            </div>
          </div>

          {!currentId ? (
            <p className="am-help-text">
              Save the ministry details first, or select an existing ministry above.
            </p>
          ) : (
            renderLeaderForm(
              "overseer",
              overseer,
              overseerFile,
              setOverseerFile
            )
          )}
        </section>

        {currentId && (
          <section className="am-panel am-danger-panel">
            <h2>Delete Ministry</h2>
            <p>
              This permanently removes the selected ministry record, including
              its saved mentor and overseer information.
            </p>

            <button
              type="button"
              className="am-button am-delete-button"
              disabled={Boolean(saving)}
              onClick={deleteMinistry}
            >
              {saving === "delete" ? "Deleting..." : "Delete Selected Ministry"}
            </button>
          </section>
        )}

        <section className="am-panel">
          <div className="am-section-heading">
            <div>
              <span className="am-eyebrow">DATABASE RECORDS</span>
              <h2>Saved Ministries</h2>
            </div>

            <button
              type="button"
              className="am-button am-secondary-button"
              onClick={load}
              disabled={loading}
            >
              Refresh
            </button>
          </div>

          <div className="am-ministry-grid">
            {items.map((item) => (
              <article className="am-ministry-card" key={item.id}>
                {item.image ? (
                  item.media_type === "video" ? (
                    <video
                      className="am-ministry-image"
                      src={item.image}
                      controls
                    />
                  ) : (
                    <img
                      className="am-ministry-image"
                      src={item.image}
                      alt={item.title}
                    />
                  )
                ) : (
                  <div className="am-ministry-placeholder">
                    {item.icon || "◇"}
                  </div>
                )}

                <div className="am-ministry-card-body">
                  <span className="am-eyebrow">
                    {item.category || "MINISTRY"}
                  </span>

                  <h3>{item.title}</h3>
                  <p>{item.description}</p>

                  <p>
                    Mentor: {parseLeader(item.mentor).name || "Not added"}
                  </p>
                  <p>
                    Overseer: {parseLeader(item.overseer).name || "Not added"}
                  </p>

                  <button
                    type="button"
                    className="am-button am-secondary-button"
                    onClick={() => {
                      chooseMinistry(String(item.id));
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Edit Ministry
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function Field({ label, full = false, children }) {
  return (
    <div className={`am-field${full ? " am-field-full" : ""}`}>
      <label>{label}</label>
      {children}
    </div>
  );
}
