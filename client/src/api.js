// В dev Vite проксирует /api на localhost:4000.
// В production фронт раздаётся тем же Express-сервером, так что /api работает.
const BASE = "/api";

function getToken() {
  return localStorage.getItem("token");
}

async function request(url, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = "Bearer " + token;

  const res = await fetch(BASE + url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  // auth
  register: (body) => request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body) => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  me: () => request("/auth/me"),

  // users
  getUsers: () => request("/users"),
  deleteUser: (id) => request(`/users/${id}`, { method: "DELETE" }),

  // projects
  getProjects: () => request("/projects"),
  createProject: (body) => request("/projects", { method: "POST", body: JSON.stringify(body) }),

  // time entries
  getTimeEntries: () => request("/time-entries"),
  createTimeEntry: (body) => request("/time-entries", { method: "POST", body: JSON.stringify(body) }),
  deleteTimeEntry: (id) => request(`/time-entries/${id}`, { method: "DELETE" }),

  // invoices
  getInvoices: () => request("/invoices"),
  getInvoice: (id) => request(`/invoices/${id}`),
  createInvoice: (body) => request("/invoices", { method: "POST", body: JSON.stringify(body) }),
  updateInvoice: (id, body) => request(`/invoices/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteInvoice: (id) => request(`/invoices/${id}`, { method: "DELETE" }),

  // stats
  getStats: () => request("/stats"),
};

// Внешний API — курсы валют. exchangerate.host работает без ключа.
export async function getExchangeRate(from, to) {
  try {
    const res = await fetch(
      `https://api.exchangerate.host/convert?from=${from}&to=${to}&amount=1`
    );
    const data = await res.json();
    return data.result || 1;
  } catch {
    return 1;
  }
}
