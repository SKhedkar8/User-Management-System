import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";

const emptyUser = { fullName: "", email: "", phone: "", department: "" };

export default function Users() {
  const [users, setUsers] = useState([]);
  const [formUser, setFormUser] = useState(emptyUser);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [viewMode, setViewMode] = useState("list");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef(null);

  async function loadUsers() {
    setError("");
    setLoading(true);
    try {
      setUsers(await api.listUsers(true));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    const visibleUsers = showInactive ? users : users.filter((user) => user.active);
    if (!query) return visibleUsers;
    return visibleUsers.filter((user) =>
      [user.fullName, user.email, user.phone, user.department]
        .some((value) => value?.toLowerCase().includes(query)),
    );
  }, [search, showInactive, users]);
  const activeCount = users.filter((user) => user.active).length;
  const inactiveCount = users.length - activeCount;
  const statistics = [
    { key: "total", label: "Total users", value: users.length, note: "Profiles in your directory" },
    { key: "active", label: "Active users", value: activeCount, note: "Available in the directory" },
    { key: "inactive", label: "Inactive users", value: inactiveCount, note: "Preserved in your records" },
  ];

  function updateField(event) {
    setFormUser((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function resetForm() {
    setFormUser(emptyUser);
    setEditingId(null);
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    const payload = {
      fullName: formUser.fullName.trim(),
      email: formUser.email.trim(),
      phone: formUser.phone.trim(),
      department: formUser.department.trim(),
    };

    try {
      if (editingId === null) {
        const created = await api.createUser(payload);
        setUsers((current) => [created, ...current]);
        setMessage(`${created.fullName} was added to the directory.`);
      } else {
        const updated = await api.updateUser(editingId, payload);
        setUsers((current) => current.map((user) => user.id === editingId ? updated : user));
        setMessage(`${updated.fullName} was updated.`);
      }
      setFormUser(emptyUser);
      setEditingId(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleEdit(user) {
    setFormUser({
      fullName: user.fullName,
      email: user.email,
      phone: user.phone || "",
      department: user.department || "",
    });
    setEditingId(user.id);
    setError("");
    setMessage("");
    if (formRef.current && typeof formRef.current.scrollIntoView === "function") {
      formRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  async function handleDelete(user) {
    if (!window.confirm(`Mark ${user.fullName} as inactive? Their data will remain in the database.`)) return;
    try {
      await api.deleteUser(user.id);
      setUsers((current) =>
        current.map((item) => item.id === user.id ? { ...item, active: false } : item),
      );
      if (editingId === user.id) resetForm();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">PEOPLE OPERATIONS</p>
          <h1>People directory</h1>
          <p className="muted">Manage your team profiles, access, and directory information.</p>
        </div>
        <span className="page-heading-note"><span className="online-indicator" /> Workspace overview</span>
      </div>

      <section className="stats-grid" aria-label="Directory statistics">
        {statistics.map((stat) => (
          <article className={`stat-card stat-${stat.key}`} key={stat.key} aria-labelledby={`stat-${stat.key}-label`}>
            <div className="stat-card-heading">
              <span className="stat-icon" aria-hidden="true">
                {stat.key === "total" ? (
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M16 20v-1.6a3.4 3.4 0 0 0-3.4-3.4H6.4A3.4 3.4 0 0 0 3 18.4V20m6.5-9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7-6.7a3.5 3.5 0 0 1 0 6.8m1 4.1h.1a3.4 3.4 0 0 1 3.4 3.4V20" />
                  </svg>
                ) : stat.key === "active" ? (
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M20 11.1V12a8 8 0 1 1-4.7-7.3M20 5l-8 8-3-3" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M12 8v4l2.5 1.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                )}
              </span>
              <span className="stat-overline">{stat.key === "total" ? "OVERVIEW" : "ACCOUNT STATUS"}</span>
            </div>
            <p className="stat-label" id={`stat-${stat.key}-label`}>{stat.label}</p>
            <strong className="stat-value">{stat.value.toLocaleString()}</strong>
            <p className="stat-note">{stat.note}</p>
          </article>
        ))}
      </section>

      <section className="form-card user-form-card" ref={formRef}>
        <div>
          <p className="eyebrow">{editingId === null ? "NEW PROFILE" : "EDIT PROFILE"}</p>
          <h2 className="section-title">{editingId === null ? "Add a user" : "Update user"}</h2>
          <p className="muted">{editingId === null ? "Enter the user's details to add them to your directory." : "Make changes to this user's profile."}</p>
        </div>
        {error && <div className="alert alert-error form-alert" role="alert">{error}</div>}
        {message && <div className="alert alert-success form-alert" role="status">{message}</div>}
        <form className="form-stack user-entry-form" onSubmit={handleSubmit}>
          <div className="form-columns">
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
                value={formUser.fullName}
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
                value={formUser.email}
              />
            </label>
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
                value={formUser.phone}
              />
            </label>
            <label>
              Department
              <input
                maxLength="100"
                name="department"
                onChange={updateField}
                placeholder="e.g. Engineering"
                value={formUser.department}
              />
            </label>
          </div>
          <div className="form-footer">
            {editingId !== null && (
              <button className="button button-quiet" onClick={resetForm} type="button">
                Cancel edit
              </button>
            )}
            <button className="button button-primary" disabled={submitting} type="submit">
              {submitting ? "Saving…" : editingId === null ? "Save user" : "Save changes"}
            </button>
          </div>
        </form>
      </section>

      <section className="table-card">
        <div className="table-toolbar">
          <div>
            <h2>User directory</h2>
            <p className="muted">{filteredUsers.length} {filteredUsers.length === 1 ? "person" : "people"} shown</p>
          </div>
          <div className="toolbar-controls">
            <div className="view-switch" role="group" aria-label="Directory view">
              <button
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                className={viewMode === "list" ? "view-switch-button selected" : "view-switch-button"}
                onClick={() => setViewMode("list")}
                type="button"
              >
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M7.5 5h9M7.5 10h9M7.5 15h9M3.5 5h.01M3.5 10h.01M3.5 15h.01" />
                </svg>
                <span>List</span>
              </button>
              <button
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
                className={viewMode === "grid" ? "view-switch-button selected" : "view-switch-button"}
                onClick={() => setViewMode("grid")}
                type="button"
              >
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <rect x="3" y="3" width="5.5" height="5.5" rx="1" />
                  <rect x="11.5" y="3" width="5.5" height="5.5" rx="1" />
                  <rect x="3" y="11.5" width="5.5" height="5.5" rx="1" />
                  <rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1" />
                </svg>
                <span>Grid</span>
              </button>
            </div>
            <label className="show-inactive-control">
              <input
                checked={showInactive}
                onChange={(event) => setShowInactive(event.target.checked)}
                type="checkbox"
              />
              <span>Show inactive</span>
            </label>
            <label className="search-field">
              <span className="search-icon" aria-hidden="true">⌕</span>
              <input aria-label="Search users" onChange={(event) => setSearch(event.target.value)} placeholder="Search users" type="search" value={search} />
            </label>
          </div>
        </div>
        {error && <div className="alert alert-error table-alert" role="alert">{error}</div>}
        {loading ? (
          <div className="empty-state">Loading users…</div>
        ) : filteredUsers.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">◎</span>
            <strong>{search ? "No users match your search" : showInactive ? "No users to display" : "Your directory is empty"}</strong>
            <span>{search ? "Try another name, email, or department." : "Add a user using the form above to get your directory started."}</span>
          </div>
        ) : viewMode === "list" ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>NAME</th>
                  <th>EMAIL</th>
                  <th>PHONE</th>
                  <th>DEPARTMENT</th>
                  <th>STATUS</th>
                  <th className="actions-heading">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="person-cell">
                        <span className="avatar">{user.fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
                        <span className="person-name">{user.fullName}</span>
                      </div>
                    </td>
                    <td>{user.email}</td>
                    <td>{user.phone || "—"}</td>
                    <td>{user.department || "—"}</td>
                    <td>
                      <span className={`status-badge ${user.active ? "status-active" : "status-inactive"}`}>
                        {user.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="row-actions">
                      {user.active ? (
                        <>
                          <button className="text-action" onClick={() => handleEdit(user)} type="button" aria-label={`Edit ${user.fullName}`}>Edit</button>
                          <button className="text-action text-danger" onClick={() => handleDelete(user)} type="button" aria-label={`Delete ${user.fullName}`}>Delete</button>
                        </>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="directory-card-grid" aria-label="User cards">
            {filteredUsers.map((user) => (
              <article className="directory-user-card" key={user.id} aria-label={`User ${user.fullName}`}>
                <div className="directory-user-heading">
                  <div className="person-cell">
                    <span className="avatar">{user.fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
                    <div className="directory-user-name">
                      <strong>{user.fullName}</strong>
                      <span>{user.department || "No department"}</span>
                    </div>
                  </div>
                  <span className={`status-badge ${user.active ? "status-active" : "status-inactive"}`}>
                    {user.active ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="directory-user-details">
                  <div><span>Email</span><strong>{user.email}</strong></div>
                  <div><span>Phone</span><strong>{user.phone || "—"}</strong></div>
                </div>
                <div className="directory-user-actions">
                  {user.active ? (
                    <>
                      <button className="text-action" onClick={() => handleEdit(user)} type="button" aria-label={`Edit ${user.fullName}`}>Edit</button>
                      <button className="text-action text-danger" onClick={() => handleDelete(user)} type="button" aria-label={`Delete ${user.fullName}`}>Delete</button>
                    </>
                  ) : (
                    <span className="muted">Inactive profiles are read-only</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
