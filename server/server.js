import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, "db.json");

const app = express();
app.use(cors());
app.use(express.json());

// В production раздаём собранный фронтенд из client/dist
const CLIENT_DIST = path.join(__dirname, "..", "client", "dist");

// Простые хелперы для работы с db.json
function readDB() {
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}
function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}
function makeId(prefix) {
  return prefix + "_" + Date.now() + Math.floor(Math.random() * 1000);
}

// Очень простая "авторизация": токен = id пользователя в base64.
// Для учебного проекта этого достаточно.
function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "No token" });
  try {
    const userId = Buffer.from(token, "base64").toString("utf8");
    const db = readDB();
    const user = db.users.find(u => u.id === userId);
    if (!user) return res.status(401).json({ error: "Invalid token" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
}

// ===== AUTH =====

app.post("/api/auth/register", async (req, res) => {
  const { name, email, password, role, hourlyRate } = req.body;
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: "Missing fields" });
  }
  if (!["freelancer", "client", "admin"].includes(role)) {
    return res.status(400).json({ error: "Invalid role" });
  }
  const db = readDB();
  if (db.users.find(u => u.email === email)) {
    return res.status(400).json({ error: "Email already registered" });
  }
  const hashed = await bcrypt.hash(password, 10);
  const user = {
    id: makeId("u"),
    name,
    email,
    password: hashed,
    role,
    createdAt: new Date().toISOString(),
  };
  if (role === "freelancer") user.hourlyRate = hourlyRate || 30;
  db.users.push(user);
  writeDB(db);
  const token = Buffer.from(user.id).toString("base64");
  const { password: _, ...safeUser } = user;
  res.json({ user: safeUser, token });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.email === email);
  if (!user) return res.status(400).json({ error: "Invalid credentials" });
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(400).json({ error: "Invalid credentials" });
  const token = Buffer.from(user.id).toString("base64");
  const { password: _, ...safeUser } = user;
  res.json({ user: safeUser, token });
});

app.get("/api/auth/me", auth, (req, res) => {
  const { password, ...safeUser } = req.user;
  res.json(safeUser);
});

// ===== USERS (admin) =====

app.get("/api/users", auth, requireRole("admin"), (req, res) => {
  const db = readDB();
  const users = db.users.map(({ password, ...rest }) => rest);
  res.json(users);
});

app.delete("/api/users/:id", auth, requireRole("admin"), (req, res) => {
  const db = readDB();
  db.users = db.users.filter(u => u.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

// ===== PROJECTS =====

app.get("/api/projects", auth, (req, res) => {
  const db = readDB();
  let projects = db.projects;
  if (req.user.role === "freelancer") {
    projects = projects.filter(p => p.freelancerId === req.user.id);
  } else if (req.user.role === "client") {
    projects = projects.filter(p => p.clientId === req.user.id);
  }
  res.json(projects);
});

app.post("/api/projects", auth, requireRole("freelancer", "admin"), (req, res) => {
  const { name, clientId, description } = req.body;
  if (!name || !clientId) return res.status(400).json({ error: "Missing fields" });
  const db = readDB();
  const project = {
    id: makeId("p"),
    name,
    clientId,
    freelancerId: req.user.role === "freelancer" ? req.user.id : req.body.freelancerId,
    description: description || "",
    status: "active",
    createdAt: new Date().toISOString(),
  };
  db.projects.push(project);
  writeDB(db);
  res.json(project);
});

// ===== TIME ENTRIES =====

app.get("/api/time-entries", auth, (req, res) => {
  const db = readDB();
  let entries = db.timeEntries;
  if (req.user.role === "freelancer") {
    entries = entries.filter(e => e.freelancerId === req.user.id);
  } else if (req.user.role === "client") {
    const myProjects = db.projects.filter(p => p.clientId === req.user.id).map(p => p.id);
    entries = entries.filter(e => myProjects.includes(e.projectId));
  }
  res.json(entries);
});

app.post("/api/time-entries", auth, requireRole("freelancer"), (req, res) => {
  const { projectId, description, minutes, date } = req.body;
  if (!projectId || !minutes) return res.status(400).json({ error: "Missing fields" });
  const db = readDB();
  const entry = {
    id: makeId("t"),
    freelancerId: req.user.id,
    projectId,
    description: description || "",
    minutes: Number(minutes),
    date: date || new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
  };
  db.timeEntries.push(entry);
  writeDB(db);
  res.json(entry);
});

app.delete("/api/time-entries/:id", auth, requireRole("freelancer", "admin"), (req, res) => {
  const db = readDB();
  db.timeEntries = db.timeEntries.filter(e => e.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

// ===== INVOICES =====

app.get("/api/invoices", auth, (req, res) => {
  const db = readDB();
  let invoices = db.invoices;
  if (req.user.role === "freelancer") {
    invoices = invoices.filter(i => i.freelancerId === req.user.id);
  } else if (req.user.role === "client") {
    invoices = invoices.filter(i => i.clientId === req.user.id);
  }
  res.json(invoices);
});

app.get("/api/invoices/:id", auth, (req, res) => {
  const db = readDB();
  const inv = db.invoices.find(i => i.id === req.params.id);
  if (!inv) return res.status(404).json({ error: "Not found" });
  res.json(inv);
});

app.post("/api/invoices", auth, requireRole("freelancer"), (req, res) => {
  const { clientId, projectId, items, taxRate, currency, dueDate } = req.body;
  if (!clientId || !items || items.length === 0) {
    return res.status(400).json({ error: "Missing fields" });
  }
  const db = readDB();
  const subtotal = items.reduce((s, it) => s + Number(it.quantity) * Number(it.rate), 0);
  const tax = subtotal * (Number(taxRate) || 0);
  const total = subtotal + tax;
  const count = db.invoices.length + 1;
  const invoice = {
    id: makeId("i"),
    number: "INV-" + String(count).padStart(3, "0"),
    freelancerId: req.user.id,
    clientId,
    projectId: projectId || null,
    items,
    subtotal,
    taxRate: Number(taxRate) || 0,
    tax,
    total,
    currency: currency || "USD",
    status: "draft",
    dueDate: dueDate || null,
    createdAt: new Date().toISOString(),
  };
  db.invoices.push(invoice);
  writeDB(db);
  res.json(invoice);
});

app.patch("/api/invoices/:id", auth, (req, res) => {
  const db = readDB();
  const idx = db.invoices.findIndex(i => i.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });

  // Клиент может только менять статус на "paid"
  if (req.user.role === "client") {
    if (db.invoices[idx].clientId !== req.user.id) return res.status(403).json({ error: "Forbidden" });
    if (req.body.status && req.body.status !== "paid") {
      return res.status(403).json({ error: "Clients can only pay invoices" });
    }
    db.invoices[idx].status = "paid";
    db.invoices[idx].paidAt = new Date().toISOString();
  } else {
    db.invoices[idx] = { ...db.invoices[idx], ...req.body };
  }
  writeDB(db);
  res.json(db.invoices[idx]);
});

app.delete("/api/invoices/:id", auth, requireRole("freelancer", "admin"), (req, res) => {
  const db = readDB();
  db.invoices = db.invoices.filter(i => i.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

// ===== STATS (для admin dashboard) =====

app.get("/api/stats", auth, requireRole("admin"), (req, res) => {
  const db = readDB();
  const totalRevenue = db.invoices
    .filter(i => i.status === "paid")
    .reduce((s, i) => s + i.total, 0);
  const pending = db.invoices.filter(i => i.status === "sent").length;
  const totalHours = db.timeEntries.reduce((s, e) => s + e.minutes, 0) / 60;
  res.json({
    users: db.users.length,
    freelancers: db.users.filter(u => u.role === "freelancer").length,
    clients: db.users.filter(u => u.role === "client").length,
    projects: db.projects.length,
    invoices: db.invoices.length,
    totalRevenue,
    pendingInvoices: pending,
    totalHours: Math.round(totalHours * 10) / 10,
  });
});

// Раздача собранного фронтенда (если есть build)
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api")) return res.status(404).json({ error: "Not found" });
    res.sendFile(path.join(CLIENT_DIST, "index.html"));
  });
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
