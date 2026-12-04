import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";

const emptyUser = { fullName: "", email: "", phone: "", department: "" };

export default function UserForm() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const [user, setUser] = useState(emptyUser);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    api.getUser(id)
      .then(setUser)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

  function updateField(event) {
    setUser((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        fullName: user.fullName.trim(),
        email: user.email.trim(),
        phone: user.phone.trim(),
        department: user.department.trim(),
      };
      if (isEditing) {
        await api.updateUser(id, payload);
      } else {
        await api.createUser(payload);
      }
      navigate("/users", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="loading-screen">Loading user…</div>;

  return (
    <div className="form-page">
      <div className="page-heading">
        <Link className="back-link" to="/users">← User directory</Link>
        <p className="eyebrow">{isEditing ? "EDIT PROFILE" : "NEW PROFILE"}</p>
        <h1>{isEditing ? "Update user" : "Add a user"}</h1>
        <p className="muted">{isEditing ? "Keep this profile's information up to date." : "Add someone new to your organization."}</p>
      </div>
      <section className="form-card">
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            Full name <span className="required">*</span>
            <input
              autoComplete="name"
              maxLength="100"
              minLength="2"
              name="fullName"
              onChange={updateField}
              placeholder="e.g. Alex Morgan"
              required
              value={user.fullName}
            />
          </label>
          <label>
            Email address <span className="required">*</span>
            <input
              autoComplete="email"
              maxLength="254"
              name="email"
              onChange={updateField}
              placeholder="alex@company.com"
              required
              type="email"
              value={user.email}
            />
          </label>
          <div className="form-columns">
            <label>
              Phone number
              <input
                autoComplete="tel"
                maxLength="30"
                name="phone"
                onChange={updateField}
                pattern="[0-9+() .-]{7,30}"
                placeholder="+1 (555) 010-1234"
                title="Use 7–30 digits, spaces, or + ( ) . -"
                value={user.phone || ""}
              />
            </label>
            <label>
              Department
              <input
                maxLength="100"
                name="department"
                onChange={updateField}
                placeholder="e.g. Engineering"
                value={user.department || ""}
              />
            </label>
          </div>
          <p className="form-hint"><span className="required">*</span> Required fields</p>
          <div className="form-footer">
            <Link className="button button-quiet" to="/users">Cancel</Link>
            <button className="button button-primary" disabled={submitting} type="submit">
              {submitting ? "Saving…" : isEditing ? "Save changes" : "Create user"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
