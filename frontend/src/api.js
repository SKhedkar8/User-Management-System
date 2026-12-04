const API_BASE = import.meta.env.VITE_API_BASE_URL || "https://localhost:8443";
let csrfToken;

function getConnectionError() {
  return new Error(
    `Cannot connect to the backend at ${API_BASE}. Start the Spring Boot backend and confirm it is connected to PostgreSQL, then try again.`,
  );
}

async function getCsrfToken() {
  if (!csrfToken) {
    let response;
    try {
      response = await fetch(`${API_BASE}/api/auth/csrf`, {
        credentials: "include",
      });
    } catch (error) {
      if (error instanceof TypeError) {
        throw getConnectionError();
      }
      throw error;
    }
    if (!response.ok) {
      throw new Error("Could not start a secure session. Please try again.");
    }
    const data = await response.json();
    csrfToken = data.token;
  }
  return csrfToken;
}

async function request(path, options = {}) {
  const method = options.method || "GET";
  const headers = { ...options.headers };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase())) {
    headers["X-XSRF-TOKEN"] = await getCsrfToken();
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
      credentials: "include",
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw getConnectionError();
    }
    throw error;
  }

  if (response.status === 204) {
    return null;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.message || "Something went wrong. Please try again.";
    const fieldErrors = data.fieldErrors
      ? Object.values(data.fieldErrors).join(" ")
      : "";
    throw new Error(fieldErrors ? `${message} ${fieldErrors}` : message);
  }
  return data;
}

export const api = {
  login: (credentials) =>
    request("/api/auth/login", { method: "POST", body: credentials }),
  register: (credentials) =>
    request("/api/auth/register", { method: "POST", body: credentials }),
  me: () => request("/api/auth/me"),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  listUsers: (includeInactive = false) =>
    request(`/api/users${includeInactive ? "?includeInactive=true" : ""}`),
  getUser: (id) => request(`/api/users/${id}`),
  createUser: (user) =>
    request("/api/users", { method: "POST", body: user }),
  updateUser: (id, user) =>
    request(`/api/users/${id}`, { method: "PUT", body: user }),
  deleteUser: (id) => request(`/api/users/${id}`, { method: "DELETE" }),
};
