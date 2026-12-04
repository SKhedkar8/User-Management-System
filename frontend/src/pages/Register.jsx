import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function Register({ onRegister }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await api.register({ email: email.trim(), password });
      onRegister(signedInUser);
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          <span className="brand-mark">P</span>
          <span>People<span className="brand-light">Desk</span></span>
        </div>
        <p className="eyebrow">GET STARTED</p>
        <h1>Create your account</h1>
        <p className="muted">Register to sign in and manage your user directory.</p>
        <form className="form-stack login-form" onSubmit={handleSubmit}>
          <label>
            Work email
            <input
              autoComplete="email"
              autoFocus
              maxLength={254}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              required
              type="email"
              value={email}
            />
          </label>
          <label>
            Password <span className="field-note">(at least 8 characters)</span>
            <input
              autoComplete="new-password"
              maxLength={72}
              minLength={8}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Create a password"
              required
              type="password"
              value={password}
            />
          </label>
          <label>
            Confirm password
            <input
              autoComplete="new-password"
              maxLength={72}
              minLength={8}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter your password"
              required
              type="password"
              value={confirmPassword}
            />
          </label>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <button className="button button-primary button-wide" disabled={submitting} type="submit">
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>
        <p className="login-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
        <p className="login-note">Registered accounts can access and manage the user directory.</p>
      </section>
      <div className="login-decoration" aria-hidden="true">
        <div className="decoration-orb orb-one" />
        <div className="decoration-orb orb-two" />
        <div className="decoration-grid" />
      </div>
    </main>
  );
}
