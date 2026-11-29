
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Church,
  Heart,
  Users,
  BookOpen,
  HandHeart,
  CalendarDays,
  CheckCircle2,
  Cross,
} from "lucide-react";
import { supabase } from "../../supabaseClient";
import "./Visit.css";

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

const highlightIcons = [Heart, Cross, BookOpen, Users];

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

export default function Visit() {
  const [content, setContent] = useState(defaultContent);

  useEffect(() => {
    let active = true;

    async function loadVisitContent() {
      const { data, error } = await supabase
        .from("visit_page_content")
        .select("content")
        .eq("section_key", "main")
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error(
          "Unable to load visit page content:",
          error.message
        );
        return;
      }

      if (data?.content) {
        setContent(mergeContent(data.content));
      }
    }

    loadVisitContent();

    return () => {
      active = false;
    };
  }, []);

  const fallbackImage = defaultContent.imageUrl;

  return (
    <main className="visit-page">
      {/* Hero */}
      <section className="visit-hero">
        <div className="visit-hero-pattern" aria-hidden="true" />

        <div className="visit-hero-content">
          <span className="visit-eyebrow">
            <span className="visit-eyebrow-line" />
            {content.heroEyebrow}
          </span>

          <h1>
            {content.heroTitle}
            <br />
            <span>{content.heroSubtitle}</span>
          </h1>

          <p>{content.heroDescription}</p>

          <div className="visit-hero-actions">
            <a
              href="#plan-your-visit"
              className="visit-button visit-button-gold"
            >
              Plan Your Visit
              <ArrowUpRight size={19} />
            </a>

            <Link
              to="/about"
              className="visit-button visit-button-outline"
            >
              Discover Our Church
              <ArrowUpRight size={19} />
            </Link>
          </div>

          <div className="visit-hero-note">
            <Heart size={18} />
            <span>Come as you are. You are welcome here.</span>
          </div>
        </div>

        <div className="visit-hero-visual">
          <div className="visit-image-frame">
            <img
              src={content.imageUrl || fallbackImage}
              alt="People gathered together for a church service"
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = fallbackImage;
              }}
            />

            <div className="visit-image-shade" />

            <div className="visit-image-caption">
              <span className="visit-caption-icon">
                <Church size={23} />
              </span>

              <div>
                <strong>Grace Love International Ministries</strong>
                <span>CONNECT · GROW · CELEBRATE</span>
              </div>
            </div>
          </div>

          <div
            className="visit-gold-decoration"
            aria-hidden="true"
          />

          <div
            className="visit-floating-cross"
            aria-hidden="true"
          >
            <Cross size={42} strokeWidth={1.2} />
          </div>
        </div>
      </section>

      {/* Welcome message */}
      <section className="visit-welcome">
        <div className="visit-welcome-icon">
          <HandHeart size={34} strokeWidth={1.5} />
        </div>

        <div className="visit-welcome-content">
          <span className="visit-section-eyebrow">
            {content.welcomeEyebrow}
          </span>

          <h2>{content.welcomeTitle}</h2>

          <p>{content.welcomeDescription}</p>
        </div>

        <div
          className="visit-welcome-decoration"
          aria-hidden="true"
        >
          <Cross size={75} strokeWidth={0.8} />
        </div>
      </section>

      {/* What to expect */}
      <section className="visit-expect section-container">
        <div className="visit-section-heading">
          <span className="visit-section-eyebrow">
            {content.expectEyebrow}
          </span>

          <h2>
            {content.expectTitle}
            <br />
            <em>{content.expectSubtitle}</em>
          </h2>

          <p>{content.expectDescription}</p>
        </div>

        <div className="visit-highlights-grid">
          {content.highlights.map((item, index) => {
            const Icon =
              highlightIcons[index % highlightIcons.length];

            return (
              <article
                className="visit-highlight-card"
                key={`${item.title}-${index}`}
              >
                <div className="visit-highlight-top">
                  <div className="visit-highlight-icon">
                    <Icon size={27} strokeWidth={1.7} />
                  </div>

                  <span className="visit-highlight-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <h3>{item.title}</h3>
                <p>{item.description}</p>

                <span className="visit-card-line" />
              </article>
            );
          })}
        </div>
      </section>

      {/* First visit steps */}
      <section className="visit-steps-section">
        <div className="visit-steps-inner">
          <div className="visit-steps-heading">
            <span className="visit-section-eyebrow">
              {content.stepsEyebrow}
            </span>

            <h2>
              {content.stepsTitle}
              <br />
              <em>{content.stepsSubtitle}</em>
            </h2>

            <p>{content.stepsDescription}</p>

            <Link to="/events" className="visit-text-link">
              Explore Our Events
              <ArrowUpRight size={18} />
            </Link>
          </div>

          <div className="visit-steps-list">
            {content.steps.map((step, index) => (
              <article
                className="visit-step"
                key={`${step.title}-${index}`}
              >
                <span className="visit-step-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>

                <CheckCircle2
                  className="visit-step-check"
                  size={22}
                  strokeWidth={1.6}
                />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Plan your visit */}
      <section
        className="visit-plan section-container"
        id="plan-your-visit"
      >
        <div className="visit-plan-card">
          <div className="visit-plan-content">
            <span className="visit-section-eyebrow">
              {content.planEyebrow}
            </span>

            <h2>{content.planTitle}</h2>

            <p>{content.planDescription}</p>

            <div className="visit-plan-actions">
              <Link
                to="/contact"
                className="visit-button visit-button-gold"
              >
                Contact Our Church
                <ArrowUpRight size={19} />
              </Link>

              <Link
                to="/events"
                className="visit-button visit-button-light"
              >
                <CalendarDays size={18} />
                View Events
              </Link>
            </div>
          </div>

          <div className="visit-plan-art" aria-hidden="true">
            <div className="visit-plan-circle visit-plan-circle-one" />
            <div className="visit-plan-circle visit-plan-circle-two" />

            <div className="visit-plan-church">
              <Church size={100} strokeWidth={1} />
              <Cross size={30} strokeWidth={1.3} />
            </div>

            <span className="visit-plan-art-caption">
              CONNECT · GROW · CELEBRATE
            </span>
          </div>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="visit-closing">
        <div
          className="visit-closing-pattern"
          aria-hidden="true"
        />

        <div className="visit-closing-content">
          <span className="visit-section-eyebrow">
            {content.closingEyebrow}
          </span>

          <h2>
            {content.closingTitle}
            <br />
            <em>{content.closingSubtitle}</em>
          </h2>

          <p>{content.closingDescription}</p>

          <Link to="/about" className="visit-closing-link">
            Get to Know Us
            <ArrowUpRight size={19} />
          </Link>
        </div>
      </section>
    </main>
  );
}
