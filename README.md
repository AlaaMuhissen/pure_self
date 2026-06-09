<div align="center">

<img src="public/ana_logo_2.jpeg" alt="ANA Logo" width="180" />

# أنا — ANA

**A modern Arabic mental wellness platform**

Connecting Arabic-speaking women with certified specialists and a rich library of self-development content — in a safe, private, and accessible space.

[![Live](https://img.shields.io/badge/status-live-brightgreen?style=flat-square)](https://pure-self.vercel.app/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript)](https://typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Clerk](https://img.shields.io/badge/Auth-Clerk-6C47FF?style=flat-square)](https://clerk.com)

</div>

---

## ✨ Overview

ANA is built for Arabic-speaking women who want a private, stigma-free environment to work on their mental wellness. Users can book one-on-one sessions with certified specialists, explore a curated content library, and track their personal growth journey — all in Arabic, all in one place.

---

## 🚀 Features

### For Users
- 📚 **Content Library** — videos, articles, books, and guided sessions with search and filtering
- 🗓 **Session Booking** — book one-on-one sessions with certified specialists, view availability in real time
- 🌿 **My Journey** — track progress, continue where you left off, visualise your level
- 📋 **Session Reports** — view specialist recommendations and notes after each session
- 👤 **Profile** — manage account, password, and subscription

### For Specialists
- 🗂 **Dashboard** — weekly schedule view, confirm or cancel bookings, write session reports
- 📋 **Reports Tab** — manage all patient reports in one place, create and edit entries
- 📅 **Schedule** — block time slots and set holidays to control availability
- 👤 **Profile** — manage bio, specialisation tags, hourly rate, and availability toggle

### For Admins
- ⚙️ **Content Management** — create, edit, publish/unpublish content with image and PDF upload
- 👥 **User Management** — manage subscriptions and grant per-user content access
- ⭐ **Reviews** — monitor ratings and reviews across all content items
- 📊 **Dashboard** — live stats: active content, draft count, subscribers, today's sessions
- 🏠 **Landing Editor** — edit the homepage quote and why-choose-us cards

---

## 🛠 Tech Stack

| Technology | Purpose |
|------------|---------|
| React 18 + TypeScript | UI framework |
| Vite | Build tool |
| React Router v6 | Client-side routing |
| Framer Motion | Animations and page transitions |
| CSS Modules | Scoped RTL/Arabic styling |
| Clerk | Authentication and user management |

---

## 📁 Project Structure

```
src/
├── app/
│   ├── context/          # SessionContext — global user + library state shape
│   ├── layout/           # MainLayout + Navbar (desktop pill bar + mobile tabs)
│   ├── providers/        # AppProviders, SessionProvider
│   └── router/           # AppRouter — all routes in one place
│
├── features/
│   ├── admin/            # Dashboard, content CRUD, stats
│   ├── content/          # Content detail page, reviews page
│   ├── landing/          # Admin landing page editor (quote + why-cards)
│   ├── public/           # Landing, auth, home, booking, private section
│   ├── reviews/          # Admin reviews management
│   ├── specialist/       # Dashboard, sessions, reports, schedule, profile
│   └── user/             # Profile, edit profile, journey, bookings, reports
│
├── hooks/                # useSession
├── lib/                  # apiFetch, apiFetchWithToken, error helpers
├── types.ts              # All shared TypeScript types
└── constants.ts          # API base URL, UI strings
```

Every feature follows the same three-layer pattern:

```
feature/
├── hooks/        # all logic, API calls, state
├── components/   # presentational sub-components
├── *.module.css  # all styles — no inline style blocks
└── Page.tsx      # pure composition — wires hook to components
```

---

## ⚙️ Getting Started

### Prerequisites
- Node.js ≥ 18
- A running ANA backend instance

### 1. Clone and install

```bash
git clone https://github.com/your-username/pure_self.git
cd ana
npm install
```

### 2. Environment variables

Create `.env` in the project root:

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_...
VITE_API_BASE_URL=https://your-api.com
```

### 3. Run

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## 📄 License

Private — all rights reserved © 2025 ANA

---

<div align="center">
  <p>Built with ❤️ for Arabic-speaking women</p>
  <p><strong>أنا — لأنكِ تستحقين</strong></p>
</div>
