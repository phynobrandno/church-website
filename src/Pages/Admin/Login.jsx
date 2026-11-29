import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import churchLogo from "../../assets/church-logo.png";
import "./Login.css";

export default function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        throw loginError;
      }

      if (!data.user) {
        throw new Error("Login failed. Please try again.");
      }

      // Correct credentials: open the admin dashboard.
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.message === "Invalid login credentials"
          ? "Incorrect email or password. Please try again."
          : err.message || "Unable to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="church-login-page">
      <div className="login-background-glow login-glow-one"></div>
      <div className="login-background-glow login-glow-two"></div>

      <Link to="/" className="login-back-home">
        <span>←</span> Back to website
      </Link>

      <section className="login-scene">
        <div className="login-card">
          <div className="login-card-top-line"></div>

          <div className="login-logo-wrapper">
            <div className="login-logo-halo"></div>
            <img
              src={churchLogo}
              alt="Grace Love International Ministries logo"
              className="login-church-logo"
            />
          </div>

          <p className="login-eyebrow">
            GRACE LOVE INTERNATIONAL MINISTRIES
          </p>

          <h1 className="login-heading">Welcome Back</h1>

          <p className="login-description">
            Sign in to access your ministry dashboard.
          </p>

          <div className="login-gold-divider">
            <span></span>
            <span className="login-divider-diamond">◆</span>
            <span></span>
          </div>

          <form className="church-login-form" onSubmit={handleSubmit}>
            <label htmlFor="login-email">Email Address</label>

            <div className="login-input-wrapper">
              <span className="login-input-icon">✉</span>

              <input
                id="login-email"
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <label htmlFor="login-password">Password</label>

            <div className="login-input-wrapper">
              <span className="login-input-icon">♙</span>

              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="login-password-toggle"
                onClick={() =>
                  setShowPassword((previous) => !previous)
                }
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            <div className="login-form-options">
              <label className="login-remember">
                <input type="checkbox" />
                <span>Remember me</span>
              </label>

              <Link
                to="/admin/reset-password"
                className="login-forgot-link"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="login-submit-button"
              disabled={loading}
            >
              <span>{loading ? "Signing In..." : "Sign In"}</span>
              <span className="login-button-arrow">
                {loading ? "…" : "→"}
              </span>
            </button>
          </form>

          <div className="login-security-note">
            <span className="login-security-icon">✧</span>
            <span>SECURE MINISTRY ACCESS</span>
          </div>
        </div>

        <p className="login-footer">
          © {new Date().getFullYear()} Grace Love International Ministries
        </p>
      </section>
    </main>
  );
}
