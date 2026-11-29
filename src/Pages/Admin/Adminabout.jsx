import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import AdminHeader from "../../Components/AdminHeader";
import "./AdminAbout.css";

const ADMIN_UID = "a8da2130-b35a-4dbe-9126-eeebef65031a";
const STORAGE_BUCKET = "about-images";

const DEFAULT_VISIBILITY = {
  hero: true,
  intro: true,
  purpose: true,
  mission: true,
  vision: true,
  values: true,
  video: false,
  community: true,
};

const DEFAULT_CONTENT = {
  hero_title: "A Place to Belong. A Faith to Grow.",
  hero_subtitle:
    "Discover who we are, what we believe, and our heart for sharing the love of God with people everywhere.",
  hero_eyebrow: "WELCOME TO OUR CHURCH FAMILY",
  hero_image_url:
    "https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&w=1200&q=85",
  hero_image_alt: "People gathered together in a church",
  hero_caption_title: "Grace Love International Ministries",
  hero_caption_subtitle: "ONE FAMILY. ONE FAITH. ONE PURPOSE.",
  hero_button_text: "Plan Your Visit",
  hero_button_link: "/visit",
  hero_secondary_button_text: "Explore Ministries",
  hero_secondary_button_link: "/ministries",

  intro_title: "More Than a Church. We Are Family.",
  intro_text:
    "Grace Love International Ministries is a Christian ministry with a heart for faith, fellowship, spiritual growth, and sharing God's love.",
  intro_eyebrow: "WHO WE ARE",
  intro_image_url:
    "https://images.unsplash.com/photo-1529070538774-1843cb3265df?auto=format&fit=crop&w=1000&q=85",
  intro_image_alt: "Church community spending time together",
  scripture_text: "Above all, love each other deeply.",
  scripture_reference: "1 PETER 4:8",
  intro_button_text: "Join Us at an Event",
  intro_button_link: "/events",

  purpose_eyebrow: "OUR HEART AND DIRECTION",
  purpose_heading: "Guided by Purpose.",
  purpose_heading_emphasis: "Grounded in Faith.",
  purpose_description:
    "Everything we do is shaped by our desire to honour God and share His love with the world.",

  mission_eyebrow: "OUR MISSION",
  mission_title: "Sharing God's Love",
  mission_text:
    "To share the love of God, nurture faith in Jesus Christ, build strong Christian relationships, and serve people with compassion and humility.",

  vision_eyebrow: "OUR VISION",
  vision_title: "Faith That Transforms Lives",
  vision_text:
    "To see lives strengthened by faith, families united in love, communities uplifted through service, and people growing in the knowledge of God's grace.",

  values_eyebrow: "WHAT WE STAND FOR",
  values_heading: "The Values That",
  values_heading_emphasis: "Define Our Family.",
  values_description:
    "Our values shape how we worship, how we serve, and how we treat every person we meet.",
  values: [
    {
      title: "Love",
      description:
        "We share God's love through kindness, compassion, forgiveness, and genuine care for every person.",
    },
    {
      title: "Faith",
      description:
        "We build our lives on the Word of God, trusting His promises and growing through prayer and worship.",
    },
    {
      title: "Community",
      description:
        "We create a welcoming church family where people belong, grow together, and encourage one another.",
    },
    {
      title: "Service",
      description:
        "We serve our church and communities with humility, generosity, and a heart to make a positive difference.",
    },
  ],

  community_eyebrow: "YOUR STORY MATTERS HERE",
  community_title: "There Is a Place for You Here.",
  community_text:
    "Come as you are. Meet our church family, experience meaningful worship, and take your next step in faith. We look forward to welcoming you.",
  community_image_url: "",
  community_button_text: "Plan Your Visit",
  community_button_link: "/visit",
  community_secondary_button_text: "See Upcoming Events",
  community_secondary_button_link: "/events",

  video_url: "",
};

const SECTION_GROUPS = [
  {
    key: "hero",
    title: "01 — Hero Section",
    description: "The first section visitors see on your About page.",
    fields: [
      ["hero_eyebrow", "Small heading", "text"],
      ["hero_title", "Main heading", "text"],
      ["hero_subtitle", "Description", "textarea"],
      ["hero_caption_title", "Image caption title", "text"],
      ["hero_caption_subtitle", "Image caption subtitle", "text"],
      ["hero_image_alt", "Image description", "text"],
      ["hero_button_text", "Main button label", "text"],
      ["hero_button_link", "Main button link", "text"],
      ["hero_secondary_button_text", "Second button label", "text"],
      ["hero_secondary_button_link", "Second button link", "text"],
    ],
    imageField: "hero_image_url",
    imageAltField: "hero_image_alt",
  },
  {
    key: "intro",
    title: "02 — Introduction",
    description: "Your church introduction, photograph, and scripture.",
    fields: [
      ["intro_eyebrow", "Small heading", "text"],
      ["intro_title", "Section heading", "text"],
      ["intro_text", "Introduction text", "textarea"],
      ["intro_image_alt", "Image description", "text"],
      ["scripture_text", "Bible verse", "textarea"],
      ["scripture_reference", "Bible verse reference", "text"],
      ["intro_button_text", "Button label", "text"],
      ["intro_button_link", "Button link", "text"],
    ],
    imageField: "intro_image_url",
    imageAltField: "intro_image_alt",
  },
  {
    key: "purpose",
    title: "03 — Purpose Heading",
    description: "The heading and description above Mission and Vision.",
    fields: [
      ["purpose_eyebrow", "Small heading", "text"],
      ["purpose_heading", "First heading line", "text"],
      ["purpose_heading_emphasis", "Emphasized heading", "text"],
      ["purpose_description", "Description", "textarea"],
    ],
  },
  {
    key: "mission",
    title: "04 — Our Mission",
    description: "Edit the mission card independently.",
    fields: [
      ["mission_eyebrow", "Small heading", "text"],
      ["mission_title", "Mission heading", "text"],
      ["mission_text", "Mission statement", "textarea"],
    ],
  },
  {
    key: "vision",
    title: "05 — Our Vision",
    description: "Edit the vision card independently.",
    fields: [
      ["vision_eyebrow", "Small heading", "text"],
      ["vision_title", "Vision heading", "text"],
      ["vision_text", "Vision statement", "textarea"],
    ],
  },
  {
    key: "values",
    title: "06 — Core Values",
    description: "Manage the heading and individual values displayed publicly.",
    fields: [
      ["values_eyebrow", "Small heading", "text"],
      ["values_heading", "First heading line", "text"],
      ["values_heading_emphasis", "Emphasized heading", "text"],
      ["values_description", "Description", "textarea"],
    ],
    isValues: true,
  },
  {
    key: "community",
    title: "07 — Community Banner",
    description: "Your closing invitation and background image.",
    fields: [
      ["community_eyebrow", "Small heading", "text"],
      ["community_title", "Main heading", "text"],
      ["community_text", "Invitation text", "textarea"],
      ["community_button_text", "Main button label", "text"],
      ["community_button_link", "Main button link", "text"],
      ["community_secondary_button_text", "Second button label", "text"],
      ["community_secondary_button_link", "Second button link", "text"],
    ],
    imageField: "community_image_url",
    imageAltField: null,
  },
  {
    key: "video",
    title: "08 — Optional Video",
    description:
      "Use a valid YouTube embed URL. Clear it to remove the video from the page.",
    fields: [["video_url", "YouTube embed URL", "url"]],
  },
];

function Field({ field, value, onChange }) {
  const [name, label, type] = field;
  const id = `about-${name}`;

  return (
    <div className="admin-about-field">
      <label htmlFor={id}>{label}</label>

      {type === "textarea" ? (
        <textarea
          id={id}
          rows={4}
          value={value ?? ""}
          onChange={(event) => onChange(name, event.target.value)}
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value ?? ""}
          onChange={(event) => onChange(name, event.target.value)}
        />
      )}
    </div>
  );
}

export default function AdminAbout() {
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [visibility, setVisibility] = useState(DEFAULT_VISIBILITY);
  const [savedImages, setSavedImages] = useState({});
  const [recordId, setRecordId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [savingSection, setSavingSection] = useState("");
  const [uploadingField, setUploadingField] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const showError = (error) => {
    console.error(error);
    setErrorMessage(error?.message || "Something went wrong.");
    setMessage("");
  };

  const loadContent = useCallback(async () => {
    setLoading(true);
    setMessage("");
    setErrorMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user || user.id !== ADMIN_UID) {
        setAuthorized(false);
        setErrorMessage("You are not authorized to edit this page.");
        return;
      }

      setAuthorized(true);

      const { data, error } = await supabase
        .from("about_page")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setRecordId(data.id);

        const loadedContent = {
          ...DEFAULT_CONTENT,
          ...data,
          values: Array.isArray(data.values)
            ? data.values
            : DEFAULT_CONTENT.values,
        };

        setContent(loadedContent);

        setSavedImages({
          hero_image_url: loadedContent.hero_image_url || "",
          intro_image_url: loadedContent.intro_image_url || "",
          community_image_url: loadedContent.community_image_url || "",
        });

        setVisibility({
          ...DEFAULT_VISIBILITY,
          ...(data.section_visibility || {}),
        });
      } else {
        setRecordId(null);
        setContent(DEFAULT_CONTENT);
        setSavedImages({});
        setVisibility(DEFAULT_VISIBILITY);
        setMessage(
          "No About page record exists yet. Save a section to create it."
        );
      }
    } catch (error) {
      showError(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  function updateField(name, value) {
    setContent((previous) => ({ ...previous, [name]: value }));
    setMessage("");
    setErrorMessage("");
  }

  async function uploadImage(event, fieldName) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select an image file.");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setErrorMessage("Please choose an image smaller than 8 MB.");
      return;
    }

    setUploadingField(fieldName);
    setMessage("");
    setErrorMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user || user.id !== ADMIN_UID) {
        throw new Error("You are not authorized to upload images.");
      }

      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const safeExtension = /^[a-z0-9]+$/.test(extension)
        ? extension
        : "jpg";

      const filename = `${Date.now()}-${crypto.randomUUID()}.${safeExtension}`;
      const path = `${user.id}/${fieldName}/${filename}`;

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(path);

      // The saved image stays unchanged until the section is saved.
      updateField(fieldName, data.publicUrl);

      setMessage(
        "New image uploaded. The previous saved image is still available. Save this section to publish the replacement."
      );
    } catch (error) {
      showError(error);
    } finally {
      setUploadingField("");
    }
  }

  function removeImageFromForm(fieldName) {
    if (!content[fieldName]) return;

    if (
      !window.confirm(
        "Remove this image from the section? Save the section to publish the removal."
      )
    ) {
      return;
    }

    // Do not delete the Storage file before the database save succeeds.
    updateField(fieldName, "");
    setMessage(
      "Image removed from the editor. Save this section to publish the removal."
    );
  }

  function cancelImageReplacement(fieldName) {
    updateField(fieldName, savedImages[fieldName] || "");
    setMessage("Image replacement cancelled. The saved image has been restored.");
  }

  function updateValue(index, key, value) {
    setContent((previous) => ({
      ...previous,
      values: previous.values.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item
      ),
    }));

    setMessage("");
    setErrorMessage("");
  }

  function addValue() {
    setContent((previous) => ({
      ...previous,
      values: [
        ...previous.values,
        { title: "", description: "" },
      ],
    }));
  }

  function removeValue(index) {
    if (
      !window.confirm(
        "Remove this core value? Save Core Values to publish the deletion."
      )
    ) {
      return;
    }

    setContent((previous) => ({
      ...previous,
      values: previous.values.filter((_, itemIndex) => itemIndex !== index),
    }));

    setMessage("");
  }

  async function saveSection(sectionKey, event) {
    event?.preventDefault();

    if (savingSection || uploadingField) return;

    setSavingSection(sectionKey);
    setMessage("");
    setErrorMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user || user.id !== ADMIN_UID) {
        throw new Error("You are not authorized to save this page.");
      }

      if (
        sectionKey === "values" &&
        !content.values.every(
          (item) => item.title?.trim() && item.description?.trim()
        )
      ) {
        throw new Error(
          "Every core value needs a title and description. Complete or remove empty values before saving."
        );
      }

      const group = SECTION_GROUPS.find((item) => item.key === sectionKey);

      if (!group) throw new Error("Unknown section.");

      const fieldNames = group.fields.map(([name]) => name);
      const patch = {};

      fieldNames.forEach((name) => {
        patch[name] = content[name];
      });

      if (group.imageField) {
        patch[group.imageField] = content[group.imageField] || "";
      }

      if (group.isValues) {
        patch.values = content.values;
      }

      const nextVisibility = {
        ...visibility,
        [sectionKey]: visibility[sectionKey] ?? true,
      };

      let result;

      if (recordId) {
        result = await supabase
          .from("about_page")
          .update({
            ...patch,
            section_visibility: nextVisibility,
            updated_at: new Date().toISOString(),
          })
          .eq("id", recordId)
          .select("id")
          .single();
      } else {
        result = await supabase
          .from("about_page")
          .insert({
            ...DEFAULT_CONTENT,
            ...content,
            ...patch,
            section_visibility: nextVisibility,
            updated_at: new Date().toISOString(),
          })
          .select("id")
          .single();
      }

      if (result.error) throw result.error;

      if (result.data?.id) {
        setRecordId(result.data.id);
      }

      // Only mark the new image as saved after the database save succeeds.
      if (group.imageField) {
        setSavedImages((previous) => ({
          ...previous,
          [group.imageField]: content[group.imageField] || "",
        }));
      }

      setMessage(
        `${group.title} saved successfully. Your public About page can now display the saved changes.`
      );
    } catch (error) {
      showError(error);
    } finally {
      setSavingSection("");
    }
  }

  async function toggleSection(sectionKey) {
    if (savingSection || uploadingField) return;

    const currentlyVisible = visibility[sectionKey] ?? true;

    const nextVisibility = {
      ...visibility,
      [sectionKey]: !currentlyVisible,
    };

    const confirmed = window.confirm(
      currentlyVisible
        ? "Hide this section from the public About page? Its saved content will be kept."
        : "Restore this section on the public About page?"
    );

    if (!confirmed) return;

    setSavingSection(`visibility-${sectionKey}`);
    setMessage("");
    setErrorMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user || user.id !== ADMIN_UID) {
        throw new Error(
          "You are not authorized to change section visibility."
        );
      }

      let result;

      if (recordId) {
        result = await supabase
          .from("about_page")
          .update({
            section_visibility: nextVisibility,
            updated_at: new Date().toISOString(),
          })
          .eq("id", recordId)
          .select("id")
          .single();
      } else {
        result = await supabase
          .from("about_page")
          .insert({
            ...DEFAULT_CONTENT,
            ...content,
            section_visibility: nextVisibility,
            updated_at: new Date().toISOString(),
          })
          .select("id")
          .single();
      }

      if (result.error) throw result.error;

      if (result.data?.id) {
        setRecordId(result.data.id);
      }

      setVisibility(nextVisibility);

      setMessage(
        currentlyVisible
          ? "Section hidden from the public page. Its content is still saved."
          : "Section restored on the public page."
      );
    } catch (error) {
      showError(error);
    } finally {
      setSavingSection("");
    }
  }

  function clearVideo() {
    if (
      !window.confirm(
        "Clear the video URL? Save the Video section to publish the change."
      )
    ) {
      return;
    }

    updateField("video_url", "");
  }

  if (loading) {
    return (
      <div className="admin-about-page">
        <AdminHeader />
        <main className="admin-about-shell">
          <p>Loading About page content...</p>
        </main>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="admin-about-page">
        <AdminHeader />

        <main className="admin-about-shell">
          <h1>About Page Editor</h1>

          <p className="admin-about-error" role="alert">
            {errorMessage}
          </p>

          <Link to="/admin/dashboard" className="admin-about-back">
            Back to Dashboard
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="admin-about-page">
      <AdminHeader />

      <main className="admin-about-shell">
        <header className="admin-about-heading">
          <p className="admin-about-eyebrow">
            GRACE LOVE INTERNATIONAL MINISTRIES
          </p>

          <h1>About Page Editor</h1>

          <p>
            Edit and save each section independently. Upload photographs
            from your computer, preview replacements, and hide or restore
            sections without losing their saved content.
          </p>

          <div className="admin-about-actions">
            <Link
              to="/about"
              className="admin-about-preview"
              target="_blank"
              rel="noreferrer"
            >
              Preview Public About Page ↗
            </Link>

            <button
              type="button"
              className="admin-about-reload"
              onClick={loadContent}
              disabled={Boolean(savingSection || uploadingField)}
            >
              Reload Saved Content
            </button>
          </div>
        </header>

        {message && (
          <p className="admin-about-success" role="status">
            {message}
          </p>
        )}

        {errorMessage && (
          <p className="admin-about-error" role="alert">
            {errorMessage}
          </p>
        )}

        {SECTION_GROUPS.map((group) => {
          const visible = visibility[group.key] ?? true;
          const isSaving = savingSection === group.key;
          const isToggling =
            savingSection === `visibility-${group.key}`;

          const savedImage = group.imageField
            ? savedImages[group.imageField] || ""
            : "";

          const currentImage = group.imageField
            ? content[group.imageField] || ""
            : "";

          const hasReplacement =
            Boolean(currentImage) && currentImage !== savedImage;

          return (
            <section className="admin-about-panel" key={group.key}>
              <div className="admin-about-values-heading">
                <div>
                  <h2>{group.title}</h2>

                  <p className="admin-about-panel-description">
                    {group.description}
                  </p>
                </div>

                <span
                  style={{
                    display: "inline-block",
                    padding: "6px 10px",
                    border: "1px solid currentColor",
                    borderRadius: "20px",
                    fontSize: "12px",
                    whiteSpace: "nowrap",
                  }}
                >
                  {visible ? "Visible" : "Hidden"}
                </span>
              </div>

              <div className="admin-about-fields">
                {group.fields.map((field) => (
                  <Field
                    key={field[0]}
                    field={field}
                    value={content[field[0]]}
                    onChange={updateField}
                  />
                ))}
              </div>

              {group.imageField && (
                <div className="admin-about-image-preview">
                  <span>Section Image Preview</span>

                  {savedImage && (
                    <div className="admin-about-saved-image">
                      <h3>Currently Saved Image</h3>

                      <img
                        src={savedImage}
                        alt={
                          group.imageAltField
                            ? content[group.imageAltField] ||
                              "Currently saved section image"
                            : "Currently saved community banner"
                        }
                      />

                      <p className="admin-about-image-status">
                        This is the image currently saved in your database.
                      </p>
                    </div>
                  )}

                  {hasReplacement && (
                    <div className="admin-about-new-image">
                      <h3>New Image Preview — Not Yet Saved</h3>

                      <img
                        src={currentImage}
                        alt={
                          group.imageAltField
                            ? content[group.imageAltField] ||
                              "New section image preview"
                            : "New community banner preview"
                        }
                      />

                      <p className="admin-about-image-status">
                        This image will replace the saved image after you
                        save this section.
                      </p>
                    </div>
                  )}

                  {!currentImage && savedImage && (
                    <div className="admin-about-image-removed">
                      <p>
                        The image is marked for removal. The saved image
                        remains on the public page until you save this section.
                      </p>
                    </div>
                  )}

                  {!currentImage && !savedImage && (
                    <p className="admin-about-panel-description">
                      No image selected. Choose a file below to upload one.
                    </p>
                  )}

                  <div className="admin-about-actions">
                    {currentImage && (
                      <button
                        type="button"
                        className="admin-about-reload"
                        onClick={() =>
                          removeImageFromForm(group.imageField)
                        }
                        disabled={Boolean(savingSection || uploadingField)}
                      >
                        Remove Image
                      </button>
                    )}

                    {hasReplacement && savedImage && (
                      <button
                        type="button"
                        className="admin-about-reload"
                        onClick={() =>
                          cancelImageReplacement(group.imageField)
                        }
                        disabled={Boolean(savingSection || uploadingField)}
                      >
                        Cancel Replacement
                      </button>
                    )}

                    {!currentImage && savedImage && (
                      <button
                        type="button"
                        className="admin-about-reload"
                        onClick={() =>
                          cancelImageReplacement(group.imageField)
                        }
                        disabled={Boolean(savingSection || uploadingField)}
                      >
                        Restore Saved Image
                      </button>
                    )}
                  </div>

                  <label
                    className="admin-about-field"
                    htmlFor={`upload-${group.imageField}`}
                  >
                    <span>
                      {uploadingField === group.imageField
                        ? "Uploading image..."
                        : "Upload image from your computer"}
                    </span>

                    <input
                      id={`upload-${group.imageField}`}
                      type="file"
                      accept="image/*"
                      onChange={(event) =>
                        uploadImage(event, group.imageField)
                      }
                      disabled={Boolean(savingSection || uploadingField)}
                    />
                  </label>

                  <span className="admin-about-field-help">
                    Maximum image size: 8 MB. The previous saved image
                    stays available until the replacement is saved.
                  </span>
                </div>
              )}

              {group.isValues && (
                <div className="admin-about-values-list">
                  {content.values.map((value, index) => (
                    <div
                      className="admin-about-value-editor"
                      key={index}
                    >
                      <div className="admin-about-value-title">
                        <h3>Core Value {index + 1}</h3>

                        <button
                          type="button"
                          className="admin-about-remove-value"
                          onClick={() => removeValue(index)}
                          disabled={Boolean(savingSection || uploadingField)}
                        >
                          Delete Value
                        </button>
                      </div>

                      <div className="admin-about-fields">
                        <div className="admin-about-field">
                          <label htmlFor={`value-title-${index}`}>
                            Value title
                          </label>

                          <input
                            id={`value-title-${index}`}
                            value={value.title ?? ""}
                            onChange={(event) =>
                              updateValue(
                                index,
                                "title",
                                event.target.value
                              )
                            }
                          />
                        </div>

                        <div className="admin-about-field">
                          <label htmlFor={`value-description-${index}`}>
                            Value description
                          </label>

                          <textarea
                            id={`value-description-${index}`}
                            rows={3}
                            value={value.description ?? ""}
                            onChange={(event) =>
                              updateValue(
                                index,
                                "description",
                                event.target.value
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="admin-about-add-value"
                    onClick={addValue}
                    disabled={Boolean(savingSection || uploadingField)}
                  >
                    + Add Core Value
                  </button>
                </div>
              )}

              {group.key === "video" && content.video_url && (
                <div className="admin-about-video-preview">
                  <span>Current video URL</span>

                  <p>{content.video_url}</p>

                  <button
                    type="button"
                    className="admin-about-reload"
                    onClick={clearVideo}
                    disabled={Boolean(savingSection || uploadingField)}
                  >
                    Clear Video URL
                  </button>
                </div>
              )}

              <div
                className="admin-about-actions"
                style={{ marginTop: "22px", flexWrap: "wrap" }}
              >
                <button
                  type="button"
                  className="admin-about-save-section"
                  onClick={() => saveSection(group.key)}
                  disabled={Boolean(savingSection || uploadingField)}
                >
                  {isSaving ? "Saving..." : `Save ${group.title}`}
                </button>

                <button
                  type="button"
                  className="admin-about-reload"
                  onClick={() => toggleSection(group.key)}
                  disabled={Boolean(savingSection || uploadingField)}
                >
                  {isToggling
                    ? "Updating..."
                    : visible
                      ? "Hide Section"
                      : "Restore Section"}
                </button>
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}