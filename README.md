# PureSelf Frontend

Frontend application for the PureSelf platform — a modern digital platform for specialists, content, subscriptions, and personal growth services.

Built using React, TypeScript, Vite, Clerk Authentication, and modern UI technologies.

---

# About The Project

PureSelf is a role-based web platform that allows users to:

- Explore premium digital content
- Watch videos
- Read articles and books
- Book specialist sessions
- Manage subscriptions
- Access personalized content

The frontend provides:

- Responsive user interface
- Authentication flows
- Protected routes
- Content browsing
- Booking pages
- Admin dashboard
- Specialist dashboard
- Mobile-friendly experience

---

# Tech Stack

## Frontend

- React
- TypeScript
- Vite

## Styling & UI

- CSS
- Responsive Design
- Framer Motion

## Authentication

- Clerk Authentication

## State Management

- React Context API

## Routing

- React Router DOM

## API Communication

- Fetch API
- REST APIs

---

# Features

## Authentication

- Sign up
- Sign in
- Sign out
- Protected routes
- Session handling
- Clerk integration

---

## User Roles

The platform supports multiple roles:

- User
- Subscribed User
- Specialist
- Admin

Each role has different permissions and access levels.

---

## Content System

Supports multiple content types:

- Videos
- Articles
- Books
- Sessions

Users can:

- Browse content
- Preview free content
- Access premium content
- View detailed pages

---

## Booking System

Users can:

- Browse specialists
- Book sessions
- View booking information

---

## Admin Dashboard

Admins can:

- Manage content
- Manage users
- Upload content
- Control platform access

---

## Responsive Design

The UI is optimized for:

- Desktop
- Tablets
- Mobile devices

---

# Project Structure

```txt
src/
│
├── app/
│   ├── providers/
│   ├── router/
│   └── context/
│
├── components/
│
├── pages/
│   ├── auth/
│   ├── admin/
│   ├── content/
│   ├── profile/
│   └── bookings/
│
├── features/
│   ├── content/
│   ├── auth/
│   └── users/
│
├── lib/
│
├── hooks/
│
├── types/
│
├── assets/
│
├── styles/
│
└── utils/
```

---

# Installation

## Clone Repository

```bash
git clone https://github.com/AlaaMuhissen/pure_self_frontend.git
```

---

## Enter Project Folder

```bash
cd pure_self_frontend
```

---

## Install Dependencies

```bash
npm install
```

---

# Environment Variables

Create a `.env` file in the root folder.

Example:

```env
VITE_API_BASE_URL= http://localhost:8080
VITE_CLERK_PUBLISHABLE_KEY=
```


---

# Running The Project

## Development Mode

```bash
npm run dev
```

---

## Production Build

```bash
npm run build
```

---

## Preview Production Build

```bash
npm run preview
```

---

# Authentication

Authentication is handled using Clerk.

Protected pages require an authenticated session.

The frontend communicates with the backend using Bearer tokens.

---

# Main Pages

## Landing Page

- Introduction to the platform
- Content previews
- Navigation to authentication

---

## Authentication Pages

- Sign In
- Sign Up

---

## Home Page

Displays:

- Featured content
- Recommended content
- Latest uploads

---

## Content Pages

Users can:

- Browse content
- Search content
- Open detailed pages

---

## Booking Pages

Users can:

- Browse specialists
- Book sessions

---

## Admin Dashboard

Admins can:

- Manage content
- Manage users
- Upload media/files

---

# API Integration

The frontend communicates with a Node.js + Express backend.

Main API areas:

- Authentication
- Content
- Users
- Bookings
- Admin operations

---

# Responsive Design

The UI is designed to work across different screen sizes.

Includes:

- Mobile navigation
- Flexible layouts
- Responsive cards
- Adaptive forms

---

# Animations

The project uses Framer Motion for:

- Page transitions
- UI animations
- Interactive components

---

# Code Quality

Includes:

- ESLint
- Prettier
- TypeScript strict typing

---

# Git Workflow

## Stage Changes

```bash
git add .
```

---

## Commit Changes

```bash
git commit -m "Implement frontend UI and authentication flow"
```

---

## Push Changes

```bash
git push
```

---

# Deployment

The frontend can be deployed using:

- Vercel
- Netlify
- Firebase Hosting

Before deployment:

- Configure environment variables
- Add production Clerk keys
- Configure backend API URL

---

# Future Improvements

- Dark mode
- Notifications
- Real-time chat
- AI recommendations
- Better analytics
- Calendar integration
- Payment system

---

# Author

Developed by Alaa Muhissen.

Software Engineer focused on building scalable and modern web applications.

---

# License

This project is for educational and portfolio purposes.