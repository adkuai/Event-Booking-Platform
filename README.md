# Event Booking Platform 

A full-stack MERN (**MongoDB, Express.js, React.js, Node.js**) web application for discovering events and booking tickets with **email OTP verification**, **JWT authentication**, **role-based access control**, **Nodemailer notifications**, and an **Admin Analytics Dashboard** — designed in a clean, original light slate & royal indigo interface with hidden scrollbars.

---

## Key Features

- **Public Event Discovery**: Search, filter by category/city, sort by date or price, paginate, and view rich event pages with live seat availability meters.
- **Original Light-Theme UI**: Crisp light palette (Slate & Royal Indigo) with built-in geometric category artwork and zero visible right-side scrollbar while preserving smooth scrolling.
- **Secure Authentication & OTP Verification**:
  - Registration requires 6-digit email OTP verification before account activation.
  - Password hashing with `bcryptjs` (cost factor 12).
  - Signed JWTs stored in `HttpOnly`, `SameSite=Lax` cookies (never saved in `localStorage`).
  - Failed-login lockout (5 consecutive failed attempts lock account for 15 minutes).
  - Forgot-password & reset-password flow via email OTP.
- **OTP-Verified Ticket Booking Workflow**:
  - Users request a single-use 6-digit booking OTP tied to their email and selected event.
  - Server performs **atomic conditional seat decrements** to prevent race conditions and overbooking.
  - Server computes ticket totals authoritatively from the database price (never trusting client totals).
  - Users can view unique booking reference passes (`EBP-XXXX-XXXX`) and cancel pending bookings (seats automatically restored).
- **Admin Analytics Dashboard**:
  - Real-time KPIs: confirmed revenue (INR `₹`), pending revenue, confirmed bookings, tickets issued, pending requests, active events, and registered members.
  - Interactive 6-month revenue trend & category revenue breakdown charts.
  - Approve or reject pending booking requests with optional admin notes; rejections atomically restore event seats and trigger Nodemailer emails.
  - Full event management (create, edit, delete with active-booking safeguard) and member directory view.

---

## Security Architecture

- **HTTP Hardening**: `helmet` security headers, `x-powered-by` disabled, strict `cors` allowlist, and browser `Origin` checks on mutating routes.
- **Injection & Abuse Protection**: Request payload size limits (`100kb`), `hpp` parameter-pollution protection, recursive NoSQL/prototype-pollution sanitizer (`$` and `.` keys stripped, `__proto__` blocked), and `zod` schema validation on every endpoint.
- **Rate Limiting**: Dedicated limiters for general API traffic, login/register endpoints, OTP generation/verification, and booking mutations.
- **OTP Cryptography**: Generated via `crypto.randomInt`, stored only as an HMAC-SHA256 hash using a separate `OTP_SECRET`, verified via `crypto.timingSafeEqual`, TTL-indexed for automatic expiry, rate-limited resend cooldown, and max verification attempt lockout.
- **Role-Based Access Control (RBAC) & IDOR Prevention**: Strict server-side `protect` and `authorize('admin')` middleware; member cancellation queries scope strictly to `{ user: req.user._id }`.
- **Safe Email Rendering**: All dynamic fields in Nodemailer HTML templates are escaped to prevent HTML injection.
- **Zero Leaked Data / Secrets**: No hardcoded passwords, tokens, or third-party personal data anywhere in the codebase.

---

## Project Structure

```text
Event Booking Platform/
├── package.json                                  # Root runner scripts
├── .gitignore
├── README.md
├── Event Booking Platform API Collection.json    # Postman API collection
├── backend/
│   ├── .env.example                              # Environment template
│   ├── package.json
│   └── src/
│       ├── config/                               # Environment validation & MongoDB setup
│       ├── controllers/                          # Auth, Events, Bookings, Admin Analytics
│       ├── middleware/                           # Auth, RBAC, RateLimit, Sanitize, Validate, Errors
│       ├── models/                               # User, OtpToken, Event, Booking
│       ├── routes/                               # REST API route definitions
│       ├── scripts/seed.js                       # Optional safe seed script (env credentials only)
│       ├── utils/                                # Crypto, JWT cookies, Nodemailer, HTML escaping
│       ├── validators/                           # Zod request schemas
│       ├── app.js
│       └── server.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── api/client.js
        ├── components/                           # Navbar, Footer, EventCard, OtpInput, Charts, etc.
        ├── context/AuthContext.jsx
        ├── pages/                                # Home, Events, Detail, Auth, User & Admin Dashboards
        └── utils/                                # INR currency/date formatting & safe URL guard
```

---

## Quick Start

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Backend Environment
Copy `backend/.env.example` to `backend/.env` and customize:
- `MONGO_URI` — defaults to local MongoDB (`mongodb://127.0.0.1:27017/event-booking-platform`). Replace with your MongoDB Atlas SRV URI if preferred.
- `JWT_SECRET` and `OTP_SECRET` — generate strong random values:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- **Email OTP (Nodemailer)**: Add your SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`). If left blank in **development mode**, the backend automatically uses an isolated Ethereal test inbox (or console logging when offline) and returns a preview URL in development responses.

### 3. Optional: Seed Admin Account & Sample Events
Set `SEED_ADMIN_PASSWORD` (minimum 8 characters) in `backend/.env`, then run:
```bash
npm run seed
```
This creates your administrator account and 6 original synthetic sample events if the events collection is empty.

### 4. Run Both Servers
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api/health`

### 5. Build for Production
```bash
npm run build
```

---

## API Overview

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/api/health` | Public | Operational health check |
| `POST` | `/api/auth/register` | Public | Create user account & send email OTP |
| `POST` | `/api/auth/verify-email` | Public | Verify registration OTP & start session |
| `POST` | `/api/auth/resend-otp` | Public | Resend verification/reset OTP |
| `POST` | `/api/auth/login` | Public | Sign in & issue HttpOnly JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Member | Get active authenticated profile |
| `POST` | `/api/auth/forgot-password` | Public | Request password reset OTP |
| `POST` | `/api/auth/reset-password` | Public | Reset password with OTP |
| `GET` | `/api/events` | Public | List/search/filter/paginate events |
| `GET` | `/api/events/:id` | Public | Get event details |
| `POST` | `/api/events` | Admin | Create new event |
| `PUT` | `/api/events/:id` | Admin | Update event (protects reserved seats) |
| `DELETE` | `/api/events/:id` | Admin | Delete event (blocked if active bookings exist) |
| `POST` | `/api/bookings/request-otp` | Member | Send booking confirmation OTP |
| `POST` | `/api/bookings` | Member | Verify OTP & atomically reserve seats |
| `GET` | `/api/bookings/my` | Member | View own booking history |
| `PATCH` | `/api/bookings/:id/cancel` | Member | Cancel own pending booking & restore seats |
| `GET` | `/api/bookings` | Admin | List all bookings with status filter |
| `PATCH` | `/api/bookings/:id/review` | Admin | Approve/reject pending booking & send email |
| `GET` | `/api/admin/analytics` | Admin | Revenue, booking counts, trends & breakdown |
| `GET` | `/api/admin/users` | Admin | List registered accounts (non-sensitive fields) |

A ready-to-import Postman collection is included as `Event Booking Platform API Collection.json`.
