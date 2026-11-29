import { useState } from "react";
import { Link } from "react-router-dom";
import "./Footer.css";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  function handleSubscribe(event) {
    event.preventDefault();

    if (!email.trim()) {
      setMessage("Please enter your email address.");
      return;
    }

    setMessage("Thank you for subscribing!");
    setEmail("");
  }

  return (
    <footer className="church-footer">
      <div className="footer-top-line" />

      <div className="footer-container">
        <div className="footer-main">
          <div className="footer-brand">
            <Link to="/" className="footer-logo">
              <span className="footer-logo-icon">✝</span>

              <span className="footer-logo-text">
                <strong>GRACE LOVE</strong>
                <span>INTERNATIONAL MINISTRIES</span>
              </span>
            </Link>

            <p className="footer-description">
              A place of grace, a family of love, and a community
              of faith. Join us as we grow together in Christ and
              share His love with the world.
            </p>

            <div className="footer-socials">
              <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook">f</a>
              <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram">◎</a>
              <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" aria-label="YouTube">▶</a>
              <a href="https://www.tiktok.com/" target="_blank" rel="noreferrer" aria-label="TikTok">♪</a>
            </div>
          </div>

          <div className="footer-column">
            <h3>Quick Links</h3>
            <span className="footer-heading-line" />
            <ul>
              <li><Link to="/">› Home</Link></li>
              <li><Link to="/about">› About Us</Link></li>
              <li><Link to="/ministries">› Ministries</Link></li>
              <li><Link to="/events">› Events</Link></li>
              <li><Link to="/sermons">› Sermons</Link></li>
              <li><Link to="/live">› Watch Live</Link></li>
            </ul>
          </div>

          <div className="footer-column">
            <h3>Get Involved</h3>
            <span className="footer-heading-line" />
            <ul>
              <li><Link to="/visit">› Plan Your Visit</Link></li>
              <li><Link to="/events">› Upcoming Events</Link></li>
              <li><Link to="/ministries">› Join a Ministry</Link></li>
              <li><a href="mailto:info@gracelove.org">› Contact Us</a></li>
            </ul>
          </div>

          <div className="footer-column footer-contact">
            <h3>Contact Us</h3>
            <span className="footer-heading-line" />

            <div className="footer-contact-item">
              <span className="footer-contact-icon">⌖</span>
              <p>
                <strong>Our Location</strong>
                <span>Visit us at our church</span>
              </p>
            </div>

            <div className="footer-contact-item">
              <span className="footer-contact-icon">☎</span>
              <p>
                <strong>Call Us</strong>
                <span>Contact the church office</span>
              </p>
            </div>

            <div className="footer-contact-item">
              <span className="footer-contact-icon">✉</span>
              <p>
                <strong>Email Us</strong>
                <a href="mailto:info@gracelove.org">info@gracelove.org</a>
              </p>
            </div>

            <div className="footer-contact-item">
              <span className="footer-contact-icon">◷</span>
              <p>
                <strong>Service Times</strong>
                <span>Sunday Worship — 9:00 AM</span>
              </p>
            </div>
          </div>
        </div>

        <div className="footer-newsletter">
          <div className="newsletter-text">
            <span className="newsletter-icon">✉</span>
            <div>
              <h3>Stay Connected</h3>
              <p>Receive church news, inspiring messages, and event updates.</p>
            </div>
          </div>

          <form className="newsletter-form" onSubmit={handleSubscribe}>
            <input
              type="email"
              placeholder="Enter your email address"
              aria-label="Email address"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <button type="submit">Subscribe <span>➜</span></button>
            {message && (
              <p className="newsletter-message" role="status">{message}</p>
            )}
          </form>
        </div>

        <div className="footer-scripture">
          <span>♡</span>
          <p>
            “Let all that you do be done in love.”
            <strong> — 1 Corinthians 16:14</strong>
          </p>
        </div>

        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} Grace Love International Ministries.
            All rights reserved.
          </p>

          <div className="footer-bottom-links">
            <a href="mailto:info@gracelove.org">Privacy</a>
            <span />
            <a href="mailto:info@gracelove.org">Terms</a>
          </div>

          <p className="footer-made-with">Made with ♡ for His glory</p>
        </div>
      </div>
    </footer>
  );
}