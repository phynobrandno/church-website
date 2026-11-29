
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  ArrowUpRight,
} from "lucide-react";
import "./Hero.css";

const slides = [
  {
    type: "image",
    src: "https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&w=1600&q=90",
    eyebrow: "WELCOME TO GRACE LOVE",
    title: "A Place to Belong.",
    highlight: "A Faith to Grow.",
    description:
      "Discover God's love, grow in faith, and find a community where every life matters.",
    position: "center",
  },
  {
    type: "video",
    src: "https://videos.pexels.com/video-files/3195394/3195394-hd_1920_1080_25fps.mp4",
    poster:
      "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=1600&q=90",
    eyebrow: "WORSHIP • FELLOWSHIP • FAITH",
    title: "Experience the",
    highlight: "Presence of God.",
    description:
      "Join us for uplifting worship, powerful teaching, and a life-changing encounter with God.",
    position: "center",
  },
  {
    type: "image",
    src: "https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=1600&q=90",
    eyebrow: "YOUR JOURNEY STARTS HERE",
    title: "Growing Together.",
    highlight: "Living with Purpose.",
    description:
      "Come as you are and discover a church family committed to love, service, and hope.",
    position: "center",
  },
];

export default function Hero() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const videoRef = useRef(null);

  const currentSlide = slides[activeSlide];

  useEffect(() => {
    if (paused) return;

    const timer = setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 6500);

    return () => clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    video.pause();
    video.currentTime = 0;

    if (currentSlide.type === "video" && !paused) {
      video.play().catch(() => {
        // The browser may block autoplay until the user interacts.
      });
    }
  }, [activeSlide, paused, currentSlide.type]);

  const goToSlide = (index) => {
    setActiveSlide((index + slides.length) % slides.length);
  };

  return (
    <section className="hero-section">
      <div className="hero-container">
        <div className="hero-content" key={activeSlide}>
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-line" />
            {currentSlide.eyebrow}
          </div>

          <h1 className="hero-heading">
            {currentSlide.title}
            <span>{currentSlide.highlight}</span>
          </h1>

          <p className="hero-description">
            {currentSlide.description}
          </p>

          <div className="hero-actions">
            <Link to="/visit" className="hero-button hero-button-primary">
              Plan Your Visit
              <ArrowUpRight size={18} />
            </Link>

            <Link to="/live" className="hero-button hero-button-secondary">
              <span className="hero-live-icon">
                <Play size={14} fill="currentColor" />
              </span>
              Watch Live
            </Link>
          </div>

          <div className="hero-welcome-note">
            <span className="hero-note-line" />
            <span>YOU ARE WELCOME HERE</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-image-frame">
            <div className="hero-media" key={activeSlide}>
              {currentSlide.type === "video" ? (
                <video
                  ref={videoRef}
                  className="hero-media-content"
                  src={currentSlide.src}
                  poster={currentSlide.poster}
                  autoPlay
                  muted
                  loop
                  playsInline
                  onEnded={() => goToSlide(activeSlide + 1)}
                />
              ) : (
                <img
                  className="hero-media-content"
                  src={currentSlide.src}
                  alt="Worship and fellowship at church"
                  style={{ objectPosition: currentSlide.position }}
                />
              )}

              <div className="hero-media-shade" />

              <div className="hero-media-caption">
                <span className="hero-caption-mark">GL</span>
                <div>
                  <strong>GRACE LOVE</strong>
                  <span>INTERNATIONAL MINISTRIES</span>
                </div>
              </div>

              {currentSlide.type === "video" && (
                <div className="hero-video-label">
                  <span className="hero-video-pulse" />
                  WORSHIP MOMENTS
                </div>
              )}
            </div>

            <span className="hero-corner hero-corner-top" />
            <span className="hero-corner hero-corner-bottom" />
          </div>

          <div className="hero-image-decoration" />

          <div className="hero-slide-controls">
            <div className="hero-slide-count">
              <span>{String(activeSlide + 1).padStart(2, "0")}</span>
              <span className="hero-count-divider">/</span>
              <span>{String(slides.length).padStart(2, "0")}</span>
            </div>

            <div className="hero-slide-dots">
              {slides.map((slide, index) => (
                <button
                  key={slide.eyebrow}
                  className={`hero-dot ${
                    activeSlide === index ? "active" : ""
                  }`}
                  onClick={() => goToSlide(index)}
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={activeSlide === index ? "true" : undefined}
                />
              ))}
            </div>

            <div className="hero-control-buttons">
              <button
                className="hero-control-button"
                onClick={() => goToSlide(activeSlide - 1)}
                aria-label="Previous slide"
              >
                <ChevronLeft size={19} />
              </button>

              <button
                className="hero-control-button"
                onClick={() => goToSlide(activeSlide + 1)}
                aria-label="Next slide"
              >
                <ChevronRight size={19} />
              </button>

              <button
                className="hero-control-button hero-pause-button"
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? "Resume slideshow" : "Pause slideshow"}
              >
                {paused ? <Play size={15} /> : <Pause size={15} />}
              </button>
            </div>
          </div>

          <div className="hero-floating-card">
            <span className="hero-floating-icon">✦</span>
            <div>
              <strong>Faith. Hope. Love.</strong>
              <span>A community for everyone</span>
            </div>
          </div>
        </div>
      </div>

      <div className="hero-bottom-line">
        <span />
        <p>ONE FAMILY · ONE FAITH · ONE PURPOSE</p>
        <span />
      </div>
    </section>
  );
}
