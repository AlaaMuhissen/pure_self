<div align="center">

<img src="public/ana_logo_2.jpeg" alt="ANA Logo" width="180" />

# أنا · ANA

**A modern Arabic mental wellness platform**

Connecting Arabic-speaking women with certified specialists and a library of self-development content, in a safe, private and accessible space.

[![Live](https://img.shields.io/badge/status-live-brightgreen?style=flat-square)](https://pure-self.vercel.app/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript)](https://typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Clerk](https://img.shields.io/badge/Auth-Clerk-6C47FF?style=flat-square)](https://clerk.com)

</div>

---

## ✨ Overview

ANA is built for Arabic-speaking women who want a private, stigma-free environment to work on their mental wellness. Users can book one-on-one sessions with specialists, explore a curated content library, and track their progress, all in Arabic.

---

## 🚀 Features

### For Users
- 📚 **Content Library**: videos, articles, books and guided sessions with search and filters
- 🗓 **Session Booking**: pick a time from the specialist's live availability; cancel upcoming bookings
- 🌿 **My Journey**: progress is saved as you open and complete content; continue where you left off and see your level
- 📋 **Session Reports**: read your specialist's recommendations after each session
- ⭐ **Reviews**: rate content you have access to
- 👤 **Profile**: name, username, photo, verified email change, password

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
│   ├── admin/            # Dashboard, content CRUD, users, reviews, landing editor
│   ├── content/          # Content detail page, reviews page
│   ├── public/           # Landing, auth, home, booking, private section
│   ├── specialist/       # Dashboard, sessions, reports, schedule, profile
│   └── user/             # Profile, edit profile, journey, bookings, reports
│
├── hooks/                # useSession
├── lib/                  # apiFetch helpers, currency formatting, errors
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
- Node.js ≥ 18
- A running [ANA backend](https://github.com/AlaaMuhissen/pure_self_backend)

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

## 📄 License

Private, all rights reserved © 2025 ANA

---

<div align="center">
  <p>Built with ❤️ for Arabic-speaking women</p>
  <p><strong>أنا · لأنكِ تستحقين</strong></p>
</div>
