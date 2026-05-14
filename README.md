# Freelancer Invoice & Time Tracker

MIS2006 Web Programming final project.
Mirolim Yadgarov — 23120351004 — Group 19.

A small web app where freelancers can track time and send invoices to their
clients. There are three roles: freelancer, client, admin.

## How to run

You need Node.js 18+.

Install deps:
```
cd server && npm install
cd ../client && npm install
```

Start backend (port 4000):
```
cd server
npm start
```

Start frontend (port 5173), in another terminal:
```
cd client
npm run dev
```

Then open http://localhost:5173.

### Test accounts

Password for all of them is `password123`:
- admin@test.com — admin
- john@test.com — freelancer
- client@test.com — client

### Running tests

```
cd client
npm test
```

## Stack

- Frontend: React 18, Vite, React Router, Tailwind CSS, React Hook Form + Yup, Recharts
- Backend: Node.js, Express, bcryptjs
- DB: a plain JSON file (`server/db.json`)
- Tests: Vitest + React Testing Library

I didn't use Firebase because the assignment also allows a custom Node.js
backend, and I wanted to keep everything local so it's easier to demo.

## Folder structure

```
freelancer-tracker/
├── client/                React app
│   ├── src/
│   │   ├── api.js                 API calls + currency exchange API
│   │   ├── App.jsx                routes
│   │   ├── main.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── components/
│   │   │   ├── Layout.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── FreelancerDashboard.jsx
│   │   │   ├── ClientDashboard.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── TimeTracker.jsx
│   │   │   ├── Invoices.jsx
│   │   │   ├── InvoiceForm.jsx
│   │   │   ├── InvoiceDetail.jsx
│   │   │   ├── Projects.jsx
│   │   │   └── Users.jsx
│   │   ├── utils/invoice.js       totals calculation (also unit tested)
│   │   └── tests/                 vitest tests
│   └── ...
├── server/
│   ├── server.js          all the routes are here
│   ├── db.json            data
│   └── package.json
└── README.md
```

## API endpoints

All endpoints except `/auth/register` and `/auth/login` need an
`Authorization: Bearer <token>` header. The token is just the user's id
encoded in base64 (kept simple for the project).

### Auth
- `POST /api/auth/register` — register a new user
- `POST /api/auth/login` — log in, returns user + token
- `GET  /api/auth/me` — get current user

### Users (admin only)
- `GET    /api/users`
- `DELETE /api/users/:id`

### Projects
- `GET  /api/projects` — list (filtered by role)
- `POST /api/projects` — freelancer or admin

### Time entries
- `GET    /api/time-entries`
- `POST   /api/time-entries` — freelancer only
- `DELETE /api/time-entries/:id`

### Invoices
- `GET    /api/invoices`
- `GET    /api/invoices/:id`
- `POST   /api/invoices` — freelancer only
- `PATCH  /api/invoices/:id` — client can only set status to "paid"
- `DELETE /api/invoices/:id`

### Stats (admin)
- `GET /api/stats` — counts and totals for the admin dashboard

### External API
- `https://api.exchangerate.host/convert` — used in the invoice form to show
  USD → target currency rate. No API key needed.

## Data models

User:
```
{
  id, name, email, password (bcrypt hash),
  role: "freelancer" | "client" | "admin",
  hourlyRate (freelancer only),
  createdAt
}
```

Project:
```
{
  id, name, clientId, freelancerId,
  description, status, createdAt
}
```

TimeEntry:
```
{
  id, freelancerId, projectId,
  description, minutes, date, createdAt
}
```

Invoice:
```
{
  id, number ("INV-001"), freelancerId, clientId, projectId,
  items: [{ description, quantity, rate }],
  subtotal, taxRate, tax, total,
  currency, status: "draft" | "sent" | "paid",
  dueDate, createdAt, paidAt
}
```

## Notes

- The token is base64(userId). Not secure, but enough for a course project.
- I extracted the invoice total calculation into `client/src/utils/invoice.js`
  so I could unit test it without rendering anything.
- The currency API has a try/catch fallback that returns 1 when it fails,
  so the form still works if the external service is down.
