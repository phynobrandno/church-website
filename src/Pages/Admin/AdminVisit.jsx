import { useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Trash2,
  Save,
} from "lucide-react";
import { supabase } from "../../supabaseClient";
import AdminHeader from "../../Components/AdminHeader";
import "./AdminVisit.css";

const STORAGE_BUCKET = "visit-images";
const SECTION_KEY = "main";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const defaultContent = {
  heroEyebrow: "YOUR PLACE IN OUR FAMILY",
  heroTitle: "Your First Visit.",
  heroSubtitle: "A Warm Welcome.",
  heroDescription:
    "We would love to meet you. Come experience faith, fellowship, meaningful worship, and the love of God at Grace Love International Ministries.",

  welcomeEyebrow: "WE ARE GLAD YOU ARE HERE",
  welcomeTitle: "There Is a Place for You Here.",
  welcomeDescription:
    "Visiting a church for the first time can feel like a big step. Whether you are new to faith, returning to church, or looking for a church family, we want you to feel welcome. We believe every person matters and that there is room for everyone to grow in God's love.",

  expectEyebrow: "YOUR EXPERIENCE",
  expectTitle: "What to Expect",
  expectSubtitle: "When You Visit.",
  expectDescription:
    "More than a service, we want you to experience a community where faith grows and love brings people together.",

  highlights: [
    {
      title: "A Warm Welcome",
      description:
        "You will be welcomed with kindness, love, and the opportunity to become part of our church family.",
    },
    {
      title: "Meaningful Worship",
      description:
        "Join us as we worship God, grow in faith, and celebrate the goodness of Jesus Christ.",
    },
    {
      title: "Biblical Teaching",
      description:
        "Discover practical encouragement and biblical teaching to help you grow in your relationship with God.",
    },
    {
      title: "A Place to Belong",
      description:
        "Meet people, build friendships, and find opportunities to connect, serve, and grow together.",
    },
  ],

  stepsEyebrow: "YOUR FIRST STEP",
  stepsTitle: "Feel at Home.",
  stepsSubtitle: "Grow in Faith.",
  stepsDescription:
    "We want your first visit to feel simple, comfortable, and meaningful. Here is how to get started.",

  steps: [
    {
      title: "Come as you are",
      description:
        "There is no special dress code to worry about. Come comfortably and prepare to experience a welcoming atmosphere.",
    },
    {
      title: "Meet our church family",
      description:
        "Our church community is here to welcome you, help you find your way, and answer your questions.",
    },
    {
      title: "Worship and grow with us",
      description:
        "Take part in worship, hear God's Word, and discover ways to continue your journey of faith.",
    },
  ],

  planEyebrow: "WE LOOK FORWARD TO MEETING YOU",
  planTitle: "Let's Plan Your Visit.",
  planDescription:
    "Have questions before joining us? Reach out to our church team for information about service times, directions, upcoming events, or anything else you would like to know.",

  closingEyebrow: "GRACE LOVE INTERNATIONAL MINISTRIES",
  closingTitle: "Come and Experience",
  closingSubtitle: "the Love of God.",
  closingDescription:
    "We look forward to welcoming you and growing together in faith, hope, and love.",

  imageUrl:
    "https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&w=1200&q=85",
};

const fieldGroups = [
  {
    key: "hero",
    title: "Hero Section",
    description: "The main heading and introduction at the top of the page.",
    fields: [
      ["heroEyebrow", "Small heading"],
      ["heroTitle", "Main heading"],
      ["heroSubtitle", "Heading subtitle"],
      ["heroDescription", "Introduction", true],
    ],
  },
  {
    key: "welcome",
    title: "Welcome Section",
    description: "The welcome message for first-time visitors.",
    fields: [
      ["welcomeEyebrow", "Small heading"],
      ["welcomeTitle", "Section heading"],
      ["welcomeDescription", "Welcome message", true],
    ],
  },
  {
    key: "expect",
    title: "What to Expect",
    description: "The introduction displayed above the highlight cards.",
    fields: [
      ["expectEyebrow", "Small heading"],
      ["expectTitle", "Main heading"],
      ["expectSubtitle", "Heading subtitle"],
      ["expectDescription", "Introduction", true],
    ],
  },
  {
    key: "steps",
    title: "First Visit Steps",
    description: "The introduction to the visitor steps.",
    fields: [
      ["stepsEyebrow", "Small heading"],
      ["stepsTitle", "Main heading"],
      ["stepsSubtitle", "Heading subtitle"],
      ["stepsDescription", "Introduction", true],
    ],
  },
  {
    key: "plan",
    title: "Plan Your Visit",
    description: "The section inviting visitors to contact the church.",
    fields: [
      ["planEyebrow", "Small heading"],
      ["planTitle", "Section heading"],
      ["planDescription", "Description", true],
    ],
  },
  {
    key: "closing",
    title: "Closing Section",
    description: "The final welcome message at the bottom of the page.",
    fields: [
      ["closingEyebrow", "Small heading"],
      ["closingTitle", "Main heading"],
      ["closingSubtitle", "Heading subtitle"],
      ["closingDescription", "Closing message", true],
    ],
  },
];

function mergeContent(savedContent) {
  return {
    ...defaultContent,
    ...(savedContent || {}),
    highlights: Array.isArray(savedContent?.highlights)
      ? savedContent.highlights
      : defaultContent.highlights,
    steps: Array.isArray(savedContent?.steps)
      ? savedContent.steps
      : defaultContent.steps,
  };
}

function getErrorMessage(error) {
  return error?.message || "Something went wrong. Please try again.";
}

export default function AdminVisit() {
  const [content, setContent] = useState(defaultContent);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [savingSections, setSavingSections] = useState({});
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const fileInputRef = useRef(null);
  const contentRef = useRef(defaultContent);
  const saveQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;

    async function loadContent() {
      setLoading(true);

      const { data, error } = await supabase
        .from("visit_page_content")
        .select("content")
        .eq("section_key", SECTION_KEY)
        .maybeSingle();

      if (!active) return;

      if (error) {
        showMessage(
          `Unable to load content: ${error.message}`,
          "error"
        );
      } else {
        const merged = mergeContent(data?.content);
        contentRef.current = merged;
        setContent(merged);
      }

      setLoading(false);
    }

    loadContent();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl("");
      return undefined;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  function showMessage(text, type = "success") {
    setMessage(text);
    setMessageType(type);
  }

  function updateContent(updater) {
    const updated =
      typeof updater === "function"
        ? updater(contentRef.current)
        : { ...contentRef.current, ...updater };

    contentRef.current = updated;
    setContent(updated);
  }

  function updateField(field, value) {
    updateContent((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setMessage("");
    setMessageType("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      showMessage("Choose a JPG, PNG, or WebP image.", "error");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      showMessage("Choose an image smaller than 5 MB.", "error");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  }

  // Queue database writes so two sections saved quickly cannot overwrite
  // each other's content with stale versions.
  function saveContentSnapshot(snapshot) {
    const write = saveQueueRef.current.then(async () => {
      const { data: existing, error: readError } = await supabase
        .from("visit_page_content")
        .select("content")
        .eq("section_key", SECTION_KEY)
        .maybeSingle();

      if (readError) throw readError;

      const latestContent = mergeContent(existing?.content);

      // Merge the latest stored content with the snapshot from this save.
      const nextContent = {
        ...latestContent,
        ...snapshot,
      };

      const { error: saveError } = await supabase
        .from("visit_page_content")
        .upsert(
          {
            section_key: SECTION_KEY,
            content: nextContent,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "section_key" }
        );

      if (saveError) throw saveError;

      return nextContent;
    });

    // Keep the queue usable even if one write fails.
    saveQueueRef.current = write.catch(() => {});
    return write;
  }

  async function handleSaveSection(sectionKey, event) {
    event.preventDefault();

    const section = fieldGroups.find((item) => item.key === sectionKey);
    if (!section) return;

    setSavingSections((previous) => ({
      ...previous,
      [sectionKey]: true,
    }));

    setMessage("");

    try {
      // Capture this section's fields at the moment Save is clicked.
      const snapshot = {};

      section.fields.forEach(([field]) => {
        snapshot[field] = contentRef.current[field];
      });

      const savedContent = await saveContentSnapshot(snapshot);

      // Keep the latest merged database content in memory.
      updateContent((previous) => ({
        ...previous,
        ...savedContent,
      }));

      showMessage(`${section.title} saved successfully.`);
    } catch (error) {
      console.error(`Failed to save ${section.title}:`, error);
      showMessage(
        `Unable to save ${section.title}: ${getErrorMessage(error)}`,
        "error"
      );
    } finally {
      setSavingSections((previous) => ({
        ...previous,
        [sectionKey]: false,
      }));
    }
  }

  async function handleSaveArray(arrayName, sectionKey, title) {
    setSavingSections((previous) => ({
      ...previous,
      [sectionKey]: true,
    }));

    setMessage("");

    try {
      const snapshot = {
        [arrayName]: contentRef.current[arrayName],
      };

      const savedContent = await saveContentSnapshot(snapshot);

      updateContent((previous) => ({
        ...previous,
        ...savedContent,
      }));

      showMessage(`${title} saved successfully.`);
    } catch (error) {
      console.error(`Failed to save ${title}:`, error);
      showMessage(
        `Unable to save ${title}: ${getErrorMessage(error)}`,
        "error"
      );
    } finally {
      setSavingSections((previous) => ({
        ...previous,
        [sectionKey]: false,
      }));
    }
  }

  async function handleUploadImage() {
    if (!selectedFile) {
      showMessage("Choose an image file before uploading.", "error");
      return;
    }

    setUploading(true);
    setMessage("");

    try {
      const extension = selectedFile.name.split(".").pop().toLowerCase();
      const safeExtension = ["jpg", "jpeg", "png", "webp"].includes(
        extension
      )
        ? extension
        : "jpg";

      const filePath = `visit-page/${Date.now()}-${crypto.randomUUID()}.${safeExtension}`;

      const { data: uploadData, error: uploadError } =
        await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(filePath, selectedFile, {
            cacheControl: "3600",
            upsert: false,
            contentType: selectedFile.type,
          });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(uploadData.path);

      const imageUrl = publicUrlData?.publicUrl;

      if (!imageUrl) {
        throw new Error("Supabase did not return a public image URL.");
      }

      const savedContent = await saveContentSnapshot({ imageUrl });

      updateContent((previous) => ({
        ...previous,
        ...savedContent,
      }));

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      showMessage("Image uploaded and published successfully.");
    } catch (error) {
      console.error("Visit image upload failed:", error);
      showMessage(
        `Image upload failed: ${getErrorMessage(error)}`,
        "error"
      );
    } finally {
      setUploading(false);
    }
  }

  function updateArrayItem(arrayName, index, field, value) {
    updateContent((previous) => ({
      ...previous,
      [arrayName]: previous[arrayName].map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      ),
    }));
  }

  function addArrayItem(arrayName) {
    const newItem =
      arrayName === "highlights"
        ? { title: "New Highlight", description: "Enter a description." }
        : { title: "New Step", description: "Enter a description." };

    updateContent((previous) => ({
      ...previous,
      [arrayName]: [...previous[arrayName], newItem],
    }));
  }

  function removeArrayItem(arrayName, index) {
    updateContent((previous) => ({
      ...previous,
      [arrayName]: previous[arrayName].filter(
        (_, itemIndex) => itemIndex !== index
      ),
    }));
  }

  if (loading) {
    return (
      <div className="admin-visit-page">
        <AdminHeader />
        <div className="admin-visit-loading">
          <LoaderCircle className="admin-visit-spinner" size={28} />
          <p>Loading Visit page content...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-visit-page">
      <AdminHeader />

      <main className="admin-visit-main">
        <div className="admin-visit-heading">
          <div>
            <span className="admin-visit-eyebrow">
              WEBSITE CONTENT MANAGEMENT
            </span>
            <h1>Manage Visit Page</h1>
            <p>
              Save each section independently. Your other sections will
              remain unchanged.
            </p>
          </div>

          <a
            className="admin-visit-preview-link"
            href="/visit"
            target="_blank"
            rel="noreferrer"
          >
            Preview Visit Page
          </a>
        </div>

        {message && (
          <div
            className={`admin-visit-message ${messageType}`}
            role="status"
          >
            {messageType === "error" ? (
              <AlertCircle size={20} />
            ) : (
              <CheckCircle2 size={20} />
            )}
            <span>{message}</span>
          </div>
        )}

        <section className="admin-visit-image-card">
          <div className="admin-visit-card-heading">
            <div className="admin-visit-heading-icon">
              <ImagePlus size={24} />
            </div>
            <div>
              <h2>Visit Page Main Image</h2>
              <p>
                Select an image from your computer and publish it to the
                public Visit page.
              </p>
            </div>
          </div>

          <div className="admin-visit-image-layout">
            <div className="admin-visit-image-preview">
              {previewUrl || content.imageUrl ? (
                <img
                  src={previewUrl || content.imageUrl}
                  alt="Visit page preview"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="admin-visit-image-empty">
                  <ImagePlus size={44} />
                  <span>No image selected</span>
                </div>
              )}
            </div>

            <div className="admin-visit-image-controls">
              <h3>Change the displayed image</h3>
              <p>
                JPG, PNG, or WebP. Maximum file size: 5 MB.
              </p>

              <input
                ref={fileInputRef}
                className="admin-visit-file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={uploading}
              />

              {selectedFile && (
                <div className="admin-visit-selected-file">
                  <ImagePlus size={17} />
                  <span>{selectedFile.name}</span>
                  <button
                    type="button"
                    className="admin-visit-clear-file"
                    onClick={() => {
                      setSelectedFile(null);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                      }
                    }}
                    disabled={uploading}
                    aria-label="Remove selected image"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}

              <button
                type="button"
                className="admin-visit-upload-button"
                onClick={handleUploadImage}
                disabled={!selectedFile || uploading}
              >
                {uploading ? (
                  <>
                    <LoaderCircle
                      className="admin-visit-spinner"
                      size={19}
                    />
                    Uploading...
                  </>
                ) : (
                  <>
                    <UploadCloud size={19} />
                    Upload Image and Publish
                  </>
                )}
              </button>

              <p className="admin-visit-image-note">
                The image and its database reference are saved automatically.
              </p>
            </div>
          </div>
        </section>

        {fieldGroups.map((group) => (
          <form
            className="admin-visit-form"
            key={group.key}
            onSubmit={(event) => handleSaveSection(group.key, event)}
          >
            <section className="admin-visit-section">
              <div className="admin-visit-section-heading">
                <h2>{group.title}</h2>
                <p>{group.description}</p>
              </div>

              <div className="admin-visit-fields">
                {group.fields.map(([field, label, multiline]) => (
                  <label
                    className={`admin-visit-field ${
                      multiline ? "full-width" : ""
                    }`}
                    key={field}
                  >
                    <span>{label}</span>

                    {multiline ? (
                      <textarea
                        value={content[field] || ""}
                        onChange={(event) =>
                          updateField(field, event.target.value)
                        }
                        rows={4}
                      />
                    ) : (
                      <input
                        type="text"
                        value={content[field] || ""}
                        onChange={(event) =>
                          updateField(field, event.target.value)
                        }
                      />
                    )}
                  </label>
                ))}
              </div>

              <div className="admin-visit-save-bar">
                <span>
                  Save changes to the {group.title.toLowerCase()} only.
                </span>

                <button
                  type="submit"
                  className="admin-visit-save-button"
                  disabled={Boolean(savingSections[group.key])}
                >
                  {savingSections[group.key] ? (
                    <>
                      <LoaderCircle
                        className="admin-visit-spinner"
                        size={19}
                      />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={19} />
                      Save {group.title}
                    </>
                  )}
                </button>
              </div>
            </section>
          </form>
        ))}

        <section className="admin-visit-section">
          <div className="admin-visit-section-heading">
            <h2>What to Expect Cards</h2>
            <p>
              Edit these cards and save them independently from the other
              sections.
            </p>
          </div>

          <div className="admin-visit-repeater">
            {content.highlights.map((item, index) => (
              <article
                className="admin-visit-repeater-card"
                key={`highlight-${index}`}
              >
                <div className="admin-visit-repeater-heading">
                  <h3>Highlight {index + 1}</h3>
                  <button
                    type="button"
                    className="admin-visit-delete-button"
                    onClick={() => removeArrayItem("highlights", index)}
                  >
                    <Trash2 size={17} />
                    Remove
                  </button>
                </div>

                <label className="admin-visit-field">
                  <span>Card title</span>
                  <input
                    value={item.title || ""}
                    onChange={(event) =>
                      updateArrayItem(
                        "highlights",
                        index,
                        "title",
                        event.target.value
                      )
                    }
                  />
                </label>

                <label className="admin-visit-field">
                  <span>Card description</span>
                  <textarea
                    rows={3}
                    value={item.description || ""}
                    onChange={(event) =>
                      updateArrayItem(
                        "highlights",
                        index,
                        "description",
                        event.target.value
                      )
                    }
                  />
                </label>
              </article>
            ))}
          </div>

          <button
            type="button"
            className="admin-visit-secondary-button"
            onClick={() => addArrayItem("highlights")}
          >
            + Add Highlight Card
          </button>

          <div className="admin-visit-save-bar">
            <span>Save only the What to Expect cards.</span>
            <button
              type="button"
              className="admin-visit-save-button"
              disabled={Boolean(savingSections.highlights)}
              onClick={() =>
                handleSaveArray(
                  "highlights",
                  "highlights",
                  "What to Expect cards"
                )
              }
            >
              {savingSections.highlights ? (
                <>
                  <LoaderCircle
                    className="admin-visit-spinner"
                    size={19}
                  />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={19} />
                  Save Highlight Cards
                </>
              )}
            </button>
          </div>
        </section>

        <section className="admin-visit-section">
          <div className="admin-visit-section-heading">
            <h2>First Visit Steps</h2>
            <p>
              Edit and save the visitor steps independently.
            </p>
          </div>

          <div className="admin-visit-repeater">
            {content.steps.map((step, index) => (
              <article
                className="admin-visit-repeater-card"
                key={`step-${index}`}
              >
                <div className="admin-visit-repeater-heading">
                  <h3>Step {index + 1}</h3>
                  <button
                    type="button"
                    className="admin-visit-delete-button"
                    onClick={() => removeArrayItem("steps", index)}
                  >
                    <Trash2 size={17} />
                    Remove
                  </button>
                </div>

                <label className="admin-visit-field">
                  <span>Step title</span>
                  <input
                    value={step.title || ""}
                    onChange={(event) =>
                      updateArrayItem(
                        "steps",
                        index,
                        "title",
                        event.target.value
                      )
                    }
                  />
                </label>

                <label className="admin-visit-field">
                  <span>Step description</span>
                  <textarea
                    rows={3}
                    value={step.description || ""}
                    onChange={(event) =>
                      updateArrayItem(
                        "steps",
                        index,
                        "description",
                        event.target.value
                      )
                    }
                  />
                </label>
              </article>
            ))}
          </div>

          <button
            type="button"
            className="admin-visit-secondary-button"
            onClick={() => addArrayItem("steps")}
          >
            + Add Visit Step
          </button>

          <div className="admin-visit-save-bar">
            <span>Save only the First Visit Steps.</span>
            <button
              type="button"
              className="admin-visit-save-button"
              disabled={Boolean(savingSections.stepsArray)}
              onClick={() =>
                handleSaveArray("steps", "stepsArray", "First Visit Steps")
              }
            >
              {savingSections.stepsArray ? (
                <>
                  <LoaderCircle
                    className="admin-visit-spinner"
                    size={19}
                  />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={19} />
                  Save Visit Steps
                </>
              )}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
