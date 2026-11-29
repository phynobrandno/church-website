
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Heart,
  Cross,
  BookOpen,
  Users,
  HandHeart,
  Globe,
  Target,
  Eye,
  Church,
} from "lucide-react";
import { supabase } from "../../supabaseClient";
import "./About.css";

const defaultContent = {
  hero_eyebrow: "WELCOME TO OUR CHURCH FAMILY",
  hero_title: "A Place to Belong. A Faith to Grow.",
  hero_subtitle:
    "Discover who we are, what we believe, and our heart for sharing the love of God with people everywhere.",
  hero_image_url:
    "https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&w=1200&q=85",
  hero_image_alt: "People gathered together in a church",
  hero_caption_title: "Grace Love International Ministries",
  hero_caption_subtitle: "ONE FAMILY. ONE FAITH. ONE PURPOSE.",
  hero_button_text: "Plan Your Visit",
  hero_button_link: "/visit",
  hero_secondary_button_text: "Explore Ministries",
  hero_secondary_button_link: "/ministries",

  intro_eyebrow: "WHO WE ARE",
  intro_title: "More Than a Church. We Are Family.",
  intro_text:
    "Grace Love International Ministries is a Christian ministry with a heart for faith, fellowship, spiritual growth, and sharing God's love.\n\nWe believe that every person matters and deserves to experience a welcoming community where they can encounter God, discover their purpose, and grow in their relationship with Jesus Christ.\n\nWhether you are taking your first steps in faith or have been walking with God for years, we invite you to grow with us as we worship, learn, pray, and serve together.",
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

const defaultVisibility = {
  hero: true,
  intro: true,
  purpose: true,
  mission: true,
  vision: true,
  values: true,
  video: false,
  community: true,
};

const valueIcons = [Heart, BookOpen, Users, HandHeart];

export default function About() {
  const [content, setContent] = useState(defaultContent);
  const [visibility, setVisibility] = useState(defaultVisibility);

  useEffect(() => {
    let active = true;

    async function loadAboutContent() {
      const { data, error } = await supabase
        .from("about_page")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error("Could not load About page content:", error.message);
        return;
      }

      if (data) {
        setContent((previous) => ({
          ...previous,
          ...data,
          values: Array.isArray(data.values)
            ? data.values
            : previous.values,
        }));

        setVisibility({
          ...defaultVisibility,
          ...(data.section_visibility || {}),
        });
      }
    }

    loadAboutContent();

    return () => {
      active = false;
    };
  }, []);

  const paragraphs = (content.intro_text || "")
    .split(/\n\s*\n/)
    .filter(Boolean);

  const values = Array.isArray(content.values) ? content.values : [];

  return (
    <main className="about-page">
      {visibility.hero && (
        <section className="about-hero">
          <div className="about-hero-pattern" />

          <div className="about-hero-content">
            <span className="about-eyebrow">
              <span />
              {content.hero_eyebrow}
            </span>

            <h1>{content.hero_title}</h1>
            <p>{content.hero_subtitle}</p>

            <div className="about-hero-actions">
              <Link
                to={content.hero_button_link || "/visit"}
                className="about-primary-button"
              >
                {content.hero_button_text}
                <ArrowUpRight size={18} />
              </Link>

              <Link
                to={content.hero_secondary_button_link || "/ministries"}
                className="about-secondary-button"
              >
                {content.hero_secondary_button_text}
              </Link>
            </div>
          </div>

          <div className="about-hero-visual">
            {content.hero_image_url && (
              <img
                src={content.hero_image_url}
                alt={content.hero_image_alt || ""}
              />
            )}

            <div className="about-image-overlay" />

            <div className="about-image-caption">
              <span className="about-caption-icon">
                <Church size={23} />
              </span>

              <div>
                <strong>{content.hero_caption_title}</strong>
                <span>{content.hero_caption_subtitle}</span>
              </div>
            </div>

            <div className="about-image-frame" />
          </div>
        </section>
      )}

      {visibility.intro && (
        <section className="about-intro section-container">
          <div className="about-intro-visual">
            <div className="about-intro-image">
              {content.intro_image_url && (
                <img
                  src={content.intro_image_url}
                  alt={content.intro_image_alt || ""}
                  loading="lazy"
                />
              )}
            </div>

            {(content.scripture_text || content.scripture_reference) && (
              <div className="about-scripture">
                <span className="about-scripture-mark">“</span>
                <p>{content.scripture_text}</p>
                <span>{content.scripture_reference}</span>
              </div>
            )}
          </div>

          <div className="about-intro-content">
            <span className="about-section-eyebrow">
              {content.intro_eyebrow}
            </span>

            <h2>{content.intro_title}</h2>

            {paragraphs.map((paragraph, index) => (
              <p key={`${index}-${paragraph.slice(0, 20)}`}>
                {paragraph}
              </p>
            ))}

            {content.intro_button_text && (
              <Link
                to={content.intro_button_link || "/events"}
                className="about-text-link"
              >
                {content.intro_button_text}
                <ArrowUpRight size={17} />
              </Link>
            )}
          </div>
        </section>
      )}

      {(visibility.purpose || visibility.mission || visibility.vision) && (
        <section className="about-purpose">
          <div className="about-purpose-inner">
            {visibility.purpose && (
              <div className="about-section-heading">
                <span className="about-section-eyebrow">
                  {content.purpose_eyebrow}
                </span>

                <h2>
                  {content.purpose_heading}
                  <br />
                  <em>{content.purpose_heading_emphasis}</em>
                </h2>

                <p>{content.purpose_description}</p>
              </div>
            )}

            {(visibility.mission || visibility.vision) && (
              <div className="about-purpose-grid">
                {visibility.mission && (
                  <article className="about-purpose-card">
                    <div className="about-purpose-icon">
                      <Target size={28} />
                    </div>

                    <span>{content.mission_eyebrow}</span>
                    <h3>{content.mission_title}</h3>
                    <p>{content.mission_text}</p>
                  </article>
                )}

                {visibility.vision && (
                  <article className="about-purpose-card">
                    <div className="about-purpose-icon">
                      <Eye size={28} />
                    </div>

                    <span>{content.vision_eyebrow}</span>
                    <h3>{content.vision_title}</h3>
                    <p>{content.vision_text}</p>
                  </article>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {visibility.values && (
        <section className="about-values section-container">
          <div className="about-section-heading">
            <span className="about-section-eyebrow">
              {content.values_eyebrow}
            </span>

            <h2>
              {content.values_heading}
              <br />
              <em>{content.values_heading_emphasis}</em>
            </h2>

            <p>{content.values_description}</p>
          </div>

          <div className="about-values-grid">
            {values.map((value, index) => {
              const ValueIcon = valueIcons[index % valueIcons.length];

              return (
                <article
                  className="about-value-card"
                  key={`${value.title}-${index}`}
                >
                  <div className="about-value-top">
                    <span className="about-value-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div className="about-value-icon">
                      <ValueIcon size={25} />
                    </div>
                  </div>

                  <h3>{value.title}</h3>
                  <p>{value.description}</p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {visibility.video && content.video_url && (
        <section className="about-video section-container">
          <div className="about-section-heading">
            <span className="about-section-eyebrow">
              GRACE LOVE INTERNATIONAL MINISTRIES
            </span>
            <h2>Watch and Connect</h2>
          </div>

          <div className="about-video-frame">
            <iframe
              src={content.video_url}
              title="Grace Love International Ministries video"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </section>
      )}

      {visibility.community && (
        <section
          className="about-community"
          style={
            content.community_image_url
              ? {
                  backgroundImage: `linear-gradient(rgba(2,31,25,.88), rgba(2,31,25,.88)), url("${content.community_image_url}")`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : undefined
          }
        >
          <div className="about-community-pattern" />

          <div className="about-community-content">
            <span className="about-section-eyebrow">
              {content.community_eyebrow}
            </span>

            <h2>{content.community_title}</h2>
            <p>{content.community_text}</p>

            <div className="about-community-actions">
              <Link
                to={content.community_button_link || "/visit"}
                className="about-primary-button"
              >
                {content.community_button_text}
                <ArrowUpRight size={18} />
              </Link>

              <Link
                to={content.community_secondary_button_link || "/events"}
                className="about-community-link"
              >
                {content.community_secondary_button_text}
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>

          <div className="about-community-icon">
            <Globe size={100} strokeWidth={0.8} />
            <Cross size={38} strokeWidth={1.2} />
          </div>
        </section>
      )}
    </main>
  );
}
