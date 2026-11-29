import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import churchLogo from "../../assets/church-logo.png";
import "./ResetPassword.css";

export default function ResetPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // STEP 1: Send the recovery code to the user's email.
  async function handleSendCode(event) {
    event.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(email.trim());

      if (resetError) {
        throw resetError;
      }

      setStep("code");

      setMessage(
        "If an account exists for this email, a password recovery email will be sent. Check your inbox and spam folder."
      );
    } catch (err) {
      setError(err.message || "Unable to send the recovery email.");
    } finally {
      setLoading(false);
    }
  }

  // STEP 2: Verify the code received by email.
  async function handleVerifyCode(event) {
    event.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: "recovery",
      });

      if (verifyError) {
        throw verifyError;
      }

      setStep("password");

      setMessage(
        "Your verification code is correct. You can now choose a new password."
      );
    } catch (err) {
      setError(
        err.message ||
          "The verification code is invalid or expired. Request a new code."
      );
    } finally {
      setLoading(false);
    }
  }

  // STEP 3: Save the new password.
  async function handleUpdatePassword(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      // Check that the recovery verification established a session.
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (!session) {
        throw new Error(
          "Your recovery session has expired. Please request a new code."
        );
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        throw updateError;
      }

      // End the recovery session after changing the password.
      await supabase.auth.signOut();

      setMessage(
        "Your password has been changed successfully. You can now sign in with your new password."
      );

      setStep("success");
    } catch (err) {
      setError(err.message || "Unable to update your password.");
    } finally {
      setLoading(false);
    }
  }

  // Request another recovery code.
  function handleTryAgain() {
    setCode("");
    setError("");
    setMessage("");
    setStep("email");
  }

  return (
    <main className="church-reset-page">
      <div className="reset-background-glow reset-glow-one"></div>
      <div className="reset-background-glow reset-glow-two"></div>

      <Link to="/admin/login" className="reset-back-link">
        <span>←</span> Back to sign in
      </Link>

      <section className="reset-scene">
        <div className="reset-card">
          <div className="reset-card-top-line"></div>

          <div className="reset-logo-wrapper">
            <img
              src={churchLogo}
              alt="Grace Love International Ministries logo"
              className="reset-church-logo"
            />
          </div>

          <p className="reset-eyebrow">
            GRACE LOVE INTERNATIONAL MINISTRIES
          </p>

          <h1 className="reset-heading">
            {step === "email" && "Forgot Password?"}
            {step === "code" && "Verify Your Email"}
            {step === "password" && "Create New Password"}
            {step === "success" && "Password Updated"}
          </h1>

          <p className="reset-description">
            {step === "email" &&
              "Enter your registered email address to receive a recovery code."}

            {step === "code" &&
              `Enter the recovery code sent to ${email.trim()}.`}

            {step === "password" &&
              "Your email has been verified. Choose a strong new password."}

            {step === "success" &&
              "Your account password has been changed successfully."}
          </p>

          <div className="reset-gold-divider">
            <span></span>
            <span>◆</span>
            <span></span>
          </div>

          {error && (
            <div className="reset-alert reset-alert-error" role="alert">
              {error}
            </div>
          )}

          {message && (
            <div className="reset-alert reset-alert-success" role="status">
              {message}
            </div>
          )}

          {/* STEP 1: EMAIL */}
          {step === "email" && (
            <form
              className="reset-form"
              onSubmit={handleSendCode}
            >
              <label htmlFor="reset-email">Email Address</label>

              <div className="reset-input-wrapper">
                <span className="reset-input-icon">✉</span>

                <input
                  id="reset-email"
                  type="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <button
                type="submit"
                className="reset-submit-button"
                disabled={loading}
              >
                {loading ? "Sending Code..." : "Send Recovery Code"}
                {!loading && <span>→</span>}
              </button>
            </form>
          )}

          {/* STEP 2: VERIFY CODE */}
          {step === "code" && (
            <form
              className="reset-form"
              onSubmit={handleVerifyCode}
            >
              <label htmlFor="reset-code">Email Verification Code</label>

              <div className="reset-input-wrapper">
                <span className="reset-input-icon">✧</span>

                <input
                  id="reset-code"
                  type="text"
                  inputMode="numeric"
                  placeholder="Enter your recovery code"
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\s/g, ""))
                  }
                  autoComplete="one-time-code"
                  maxLength={12}
                  required
                />
              </div>

              <button
                type="submit"
                className="reset-submit-button"
                disabled={loading}
              >
                {loading ? "Verifying..." : "Verify Code"}
                {!loading && <span>→</span>}
              </button>

              <button
                type="button"
                className="reset-secondary-button"
                onClick={handleTryAgain}
                disabled={loading}
              >
                Use another email or request a new code
              </button>
            </form>
          )}

          {/* STEP 3: NEW PASSWORD */}
          {step === "password" && (
            <form
              className="reset-form"
              onSubmit={handleUpdatePassword}
            >
              <label htmlFor="new-password">New Password</label>

              <div className="reset-input-wrapper">
                <span className="reset-input-icon">♙</span>

                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your new password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  className="reset-password-toggle"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <label htmlFor="confirm-password">
                Confirm New Password
              </label>

              <div className="reset-input-wrapper">
                <span className="reset-input-icon">♙</span>

                <input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your new password again"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </div>

              <p className="reset-password-hint">
                Use at least 8 characters.
              </p>

              <button
                type="submit"
                className="reset-submit-button"
                disabled={loading}
              >
                {loading ? "Updating Password..." : "Update Password"}
                {!loading && <span>→</span>}
              </button>
            </form>
          )}

          {/* STEP 4: SUCCESS */}
          {step === "success" && (
            <button
              type="button"
              className="reset-submit-button"
              onClick={() => navigate("/admin/login", { replace: true })}
            >
              Return to Sign In <span>→</span>
            </button>
          )}

          <div className="reset-security-note">
            <span>✧</span>
            <span>SECURE MINISTRY ACCESS</span>
          </div>
        </div>

        <p className="reset-footer">
          © {new Date().getFullYear()} Grace Love International Ministries
        </p>
      </section>
    </main>
  );
}