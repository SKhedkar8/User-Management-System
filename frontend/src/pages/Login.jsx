import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const signedInUser = await api.login({ email, password });
      onLogin(signedInUser);
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-label="Sign in">
        <Link className="login-brand" to="/login" aria-label="PeopleDesk home">
          <span className="brand-mark">P</span>
          <span>People<span className="brand-light">Desk</span></span>
        </Link>
        <div className="login-heading">
          <p className="eyebrow">WELCOME BACK</p>
          <h1>Sign in to PeopleDesk</h1>
          <p className="muted">Enter your details to access your workspace.</p>
        </div>
        <form className="form-stack login-form" onSubmit={handleSubmit}>
          <label>
            Work email
            <input
              autoComplete="username"
              autoFocus
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              required
              type="email"
              value={email}
            />
          </label>
          <label>
            Password
            <span className="password-field">
              <input
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="password-visibility"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </span>
          </label>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <button className="button button-primary button-wide login-submit" disabled={submitting} type="submit">
            <span>{submitting ? "Signing in…" : "Sign in to workspace"}</span>
          </button>
        </form>
        <div className="login-register">
          <span>New to PeopleDesk?</span>
          <Link to="/register">Create an account</Link>
        </div>
        <p className="login-security-note">Your account and workspace are protected.</p>
      </section>
    </main>
  );
}
