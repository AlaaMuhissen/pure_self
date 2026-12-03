<div align="center">

<img src="public/ana_logo_2.jpeg" alt="Lubna Space logo" width="180" />

# Lubna Space

**A modern Arabic mental wellness platform**

Connecting Arabic-speaking women with certified specialists and a library of self-development content, in a safe, private and accessible space.

[![CI](https://github.com/AlaaMuhissen/pure_self/actions/workflows/ci.yml/badge.svg)](https://github.com/AlaaMuhissen/pure_self/actions/workflows/ci.yml)
[![Live](https://img.shields.io/badge/status-live-brightgreen?style=flat-square)](https://pure-self.vercel.app/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript)](https://typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Clerk](https://img.shields.io/badge/Auth-Clerk-6C47FF?style=flat-square)](https://clerk.com)

</div>

---

## ✨ Overview

Lubna Space is built for Arabic-speaking women who want a private, stigma-free environment to work on their mental wellness. Users can book one-on-one sessions with specialists, explore a curated content library, and track their progress, all in Arabic.

---

## 🚀 Features

### For Users
- 📚 **Content Library**: videos, articles, books and guided sessions with search and filters
- 🗓 **Session Booking**: pick a time from the specialist's live availability; cancel upcoming bookings
- 🌿 **My Journey**: progress is saved as you open and complete content; continue where you left off and see your level
- 📋 **Session Reports**: read your specialist's recommendations after each session
- ⭐ **Reviews**: rate content you have access to
- 👤 **Profile**: name, username, photo, verified email change, password

### Community (paid membership)
- 🌸 **Members-only feed**: posts and announcements with images and files, likes, threaded comments, pinned comments
- 🎬 **Video library**: protected playback (signed, short-lived player links, a moving watermark with the member's email, a limit on devices at once), categories, search, and "continue watching" across devices
- 🔔 **Notifications**: in the site, by email and as phone/browser push, with per-topic settings
- 🔓 **Fair access**: after a subscription lapses, a member keeps everything published while she paid; newer posts unlock when she renews
- 💬 **Joining over WhatsApp**: the admin records the payment and the membership opens automatically

### For Specialists
- 🗂 **Dashboard**: schedule by day, confirm/reject/complete bookings (confirming sends a calendar invitation by email), write session reports
- 📋 **Reports**: all patient reports in one place: create, edit, delete
- 📅 **Schedule**: block time ranges or whole days so they can't be booked
- 👤 **Profile**: bio, specialisation tags, session price, availability toggle

### For Admins
- ⚙️ **Content Management**: create, edit, publish/unpublish content with image and PDF upload
- 👥 **User Management**: manage subscriptions and grant per-user content access
- ⭐ **Reviews**: ratings overview and moderation across all content
- 📊 **Dashboard**: published and draft counts, subscribers, today's sessions
- 🏠 **Landing Editor**: edit the homepage quote and why-choose-us cards
- 🌸 **Community admin**: members and payments, content and videos, comment moderation and bans, notifications to member groups, analytics (paying members over time, revenue, renewals, video completion), and a change log of every admin action

---

## 🛠 Tech Stack

| Technology | Purpose |
|------------|---------|
| React 19 + TypeScript | UI framework |
| Vite | Build tool |
| React Router v7 | Client-side routing |
| Framer Motion | Animations and page transitions |
| CSS Modules | Scoped RTL/Arabic styling |
| Clerk | Authentication and user management |
| TipTap | Post editor (sanitised again on the server) |
| tus-js-client | Resumable video uploads straight to Bunny Stream |
| Web Push + service worker | Phone and browser notifications |
| Vitest + Testing Library | Unit and component tests |
| Playwright + axe-core | End-to-end and accessibility tests |
| GitHub Actions | Lint, type check, tests and build on every pull request |

### Architecture

```mermaid
flowchart LR
  U[Browser<br/>React SPA on Vercel] -->|REST + Clerk token| API[Express API<br/>on Render]
  U -->|sign in| CL[Clerk]
  API -->|verify token| CL
  API --> DB[(Postgres<br/>Supabase)]
  API -->|signed URLs| ST[Supabase Storage<br/>private bucket]
  U -->|resumable upload, signed by the API| BN[Bunny Stream]
  U -->|player iframe, token valid 5 min| BN
  BN -->|webhook: processing done| API
  API -->|email| EM[Resend / Gmail]
  API -->|Web Push, VAPID| U
  CR[cron-job.org<br/>every 5 min] -->|scheduled posts, expiry,<br/>reminders, delivery retries| API
```

Every access rule is enforced by the API; the site only hides what the API already refuses.

---

## 📁 Project Structure

```
src/
├── app/
│   ├── context/          # SessionContext: global user + library state
│   ├── layout/           # MainLayout + Navbar (desktop pill bar + mobile tabs)
│   ├── providers/        # AppProviders, SessionProvider
│   └── router/           # AppRouter: all routes in one place
│
├── features/
│   ├── admin/            # Dashboard, content CRUD, users, reviews, landing editor, community admin
│   ├── community/        # Community feed, posts, videos, notifications
│   ├── content/          # Content detail page, reviews page
│   ├── public/           # Landing, auth, home, booking, private section
│   ├── specialist/       # Dashboard, sessions, reports, schedule, profile
│   └── user/             # Profile, edit profile, journey, bookings, reports
│
├── hooks/                # useSession
├── lib/                  # apiFetch helpers, currency formatting, errors
├── shared/motion/        # animation timings, MotionProvider (reduced motion), page fade
├── test/                 # Vitest setup
├── types.ts              # All shared TypeScript types
└── constants.ts          # API base URL, UI strings, Clerk error translations
```

Features follow the same pattern:

```
feature/
├── hooks/        # logic, API calls, state
├── components/   # presentational sub-components
├── *.module.css  # styles
└── Page.tsx      # composition: wires hooks to components
```

---

## ⚙️ Getting Started

### Prerequisites
- Node.js 22 (the test tools need it; the app itself builds on 18+)
- A running [backend](https://github.com/AlaaMuhissen/pure_self_backend)

### 1. Clone and install

```bash
git clone https://github.com/AlaaMuhissen/pure_self.git
cd pure_self
npm install
```

### 2. Environment variables

Create `.env` in the project root:

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_...
VITE_API_BASE_URL=https://your-api.com
VITE_ADMIN_WHATSAPP_NUMBER=9627XXXXXXXX   # subscriptions and purchases are arranged over WhatsApp
```

### 3. Run

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## 🧪 Tests

```bash
npm test             # unit and component tests (Vitest)
npm run test:e2e     # end-to-end tests (Playwright), desktop and phone sizes
npm run lint
npm run typecheck
```

For the first end-to-end run, install the browser once with `npx playwright install chromium`.

**Unit tests** (`src/**/*.test.ts(x)`): price and date formatting, Arabic error messages, the chart's axis ticks and keyboard readout, the push key decoding, and the shared unread counter that lets both notification bells use one request.

**End-to-end tests** (`e2e/`) run the real app with sign-in and the API replaced by stand-ins ([`vite.e2e.config.ts`](vite.e2e.config.ts)), so they need no accounts, keys or network. The API answers come from [`e2e/fixtures`](e2e/fixtures), which were produced by running the real backend services against Postgres, so they have the live API's shape. They cover:

- joining the community (terms must be accepted first), liking, comments, the video player and its watermark, and what an expired member can still read
- who can open the admin area: signed-out visitors and members are turned away, specialists only see the content tabs
- member filters, a member's payments, the analytics charts with the keyboard, the table view
- notifications: the unread count, mark all as read
- accessibility: axe-core finds no WCAG A/AA issues on 10 community and admin pages

[GitHub Actions](.github/workflows/ci.yml) runs all of it on every pull request. The backend has its own suites against a real Postgres; see the [backend README](https://github.com/AlaaMuhissen/pure_self_backend#tests).

---

## 📄 License

Private, all rights reserved © 2025 Lubna Space

---

<div align="center">
  <p>Built with ❤️ for Arabic-speaking women</p>
  <p><strong>أنا · لأنكِ تستحقين</strong></p>
</div>
