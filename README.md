# Todo App

A full-stack todo application where each user can sign up, log in, and organise their tasks into **lists** (for example *University* or *Work*). Tasks support priorities, due dates, subtasks, filtering, sorting, and drag-and-drop ordering. All data is stored securely per user in a PostgreSQL database.

**Live demo:** https://todo-app-xi-orcin.vercel.app

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Data model](#data-model)
- [API reference](#api-reference)
- [Technical highlights & challenges](#technical-highlights--challenges)
- [AI collaboration](#ai-collaboration)
- [Getting started (local development)](#getting-started-local-development)
- [Environment variables](#environment-variables)
- [Deployment](#deployment)
- [Security notes](#security-notes)
- [Known limitations and roadmap](#known-limitations-and-roadmap)

---

## Features

### Accounts and authentication
- **Sign up** with an email and a password (minimum 8 characters).
- **Log in** with email and password. Wrong email and wrong password produce the same error message, preventing email enumeration.
- Passwords are **hashed with bcrypt** and never stored in plain text.
- Authentication uses a **JWT** valid for **7 days**. The user stays logged in after closing the browser until the token expires or they log out.
- If a token expires or becomes invalid, the app logs the user out automatically.
- Every user only sees and modifies **their own** lists, todos, and subtasks. Ownership is checked on the server for every request.

### Lists (projects)
- A home screen shows **all of the user's lists**, with the live count of todos in each.
- **Create** a list by typing a name (for example *University*, *Work*, *Personal*).
- **Open** a list to see and manage its todos, using the back button to return to the overview.
- **Delete** a list with a confirmation safeguard, which cascades to delete all associated todos and subtasks.

### Todos
- **Add** a todo to the current list, optionally with a priority and a due date.
- **Mark as done** or undone with a checkbox.
- **Edit the text** by double-clicking it (`Enter` to save, `Escape` to cancel).
- **Edit details** (priority and due date) with the edit action. Priority and due date can also be cleared.
- **Delete** a single todo or clear all completed todos for the active list.
- Dynamic counter tracking remaining items.

### Priorities and due dates
- Three priority levels: **low**, **medium**, and **high**, rendered as colour-coded badges.
- Due dates assigned per todo with automatic highlighting for overdue, incomplete tasks.

### Subtasks
- Each todo supports an arbitrary number of **subtasks**.
- Inline subtask input, tick-off functionality, and deletion. Cascades automatically upon parent deletion.

### Filtering, sorting, and ordering
- **Filters:** All, active, or completed.
- **Sorting:** None, priority (high to low), priority (low to high), or due date.
- **Drag and drop:** Reorder todos using mouse or keyboard controls via `@dnd-kit`. Dragging temporarily disables while custom sorting options are active.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Backend | Node.js, Express 5, TypeScript |
| Authentication | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| ORM | Prisma 7 with the `@prisma/adapter-pg` driver adapter |
| Database | PostgreSQL hosted on [Neon](https://neon.tech) |
| Hosting | Vercel (frontend and backend deployed as two separate projects) |

---

## Project structure

```
todo-app/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # Database models
│   │   └── migrations/            # SQL migrations
│   ├── prisma7.config.ts          # Prisma configuration (schema path, datasource)
│   ├── src/
│   │   ├── index.ts               # Express app, auth middleware and all routes
│   │   ├── prisma.ts              # Prisma client setup (with pg adapter)
│   │   └── generated/prisma/      # Generated Prisma client (not committed)
│   ├── package.json
│   └── .env                       # Local secrets (not committed)
│
└── frontend/
    ├── src/
    │   ├── App.tsx                # Switches between login, home and list screens
    │   ├── Home.tsx               # Overview of all lists (add / open / delete)
    │   ├── List.tsx               # A single list: todos, filters, sorting, drag and drop
    │   ├── api.ts                 # fetch helper that adds the auth token
    │   ├── types.ts               # Shared TypeScript types
    │   └── components/
    │       ├── AuthForm.tsx       # Login / sign up form
    │       ├── AddTodo.tsx        # Form to add a todo
    │       ├── TodoItem.tsx       # A single todo row
    │       └── SubtaskList.tsx    # Subtasks of a todo
    └── package.json
```

---

## Data model

```
User ──< List ──< Todo ──< Subtask
  └────────────────^
```

| Model | Fields |
|---|---|
| **User** | `id`, `email` (unique), `passwordHash`, `createdAt` |
| **List** | `id`, `name`, `createdAt`, `userId` |
| **Todo** | `id`, `text`, `done`, `priority`, `dueDate`, `position`, `createdAt`, `userId`, `listId` |
| **Subtask** | `id`, `text`, `done`, `createdAt`, `todoId` |

All relations use `onDelete: Cascade` to maintain data integrity.

---

## API reference

All routes except `/health` and `/api/auth/*` require the header `Authorization: Bearer <token>`.

### Health and authentication

| Method | Route | Description |
|---|---|---|
| GET | `/health` | Returns `{ "ok": true }` |
| POST | `/api/auth/signup` | Create an account. Body: `{ email, password }`. Returns `{ token, user }` |
| POST | `/api/auth/login` | Log in. Body: `{ email, password }`. Returns `{ token, user }` |

### Lists

| Method | Route | Description |
|---|---|---|
| GET | `/api/lists` | All lists of the current user, with a todo count |
| POST | `/api/lists` | Create a list. Body: `{ name }` |
| DELETE | `/api/lists/:id` | Delete a list and everything in it |

### Todos

| Method | Route | Description |
|---|---|---|
| GET | `/api/todos?listId=...` | Todos of one list, including their subtasks |
| POST | `/api/todos` | Create a todo. Body: `{ text, listId, priority?, dueDate? }` |
| PATCH | `/api/todos/:id` | Update any of `text`, `done`, `priority`, `dueDate` |
| DELETE | `/api/todos/:id` | Delete one todo |
| DELETE | `/api/todos/completed?listId=...` | Delete all completed todos of a list |

### Subtasks

| Method | Route | Description |
|---|---|---|
| POST | `/api/todos/:todoId/subtasks` | Add a subtask. Body: `{ text }` |
| PATCH | `/api/subtasks/:id` | Update `text` and/or `done` |
| DELETE | `/api/subtasks/:id` | Delete a subtask |

---

## Technical highlights & challenges

- **Serverless PostgreSQL & Prisma 7:** Configured Prisma 7 with `@prisma/adapter-pg` to ensure proper connection pooling and seamless compatibility with Neon's serverless environment hosted on Vercel.
- **Client-Side vs. Server-Side Sort/Filter State:** Managed complex UI state interactions between `@dnd-kit` drag-and-drop ordering states and relational data filters, implementing fallback rules when sorting options are active.
- **Strict User Data Isolation:** Implemented server-side ownership validation across all relational lookups so that users can only access their own records.

---

## AI collaboration

This project was built with the assistance of AI (acting as a pair programming copilot) to accelerate development across several areas:

- **Architecture & Schema Sparring:** Discussing database relationships (`User`, `List`, `Todo`, `Subtask`), cascade deletion patterns, and Prisma configuration adjustments.
- **Boilerplate & State Logic:** Speeding up the boilerplate setup for complex UI interactions, such as integrating `@dnd-kit` sensors and multi-field sorting states in React.
- **Debugging & Edge Cases:** Helping troubleshoot asynchronous Express endpoints, TypeScript typing nuances, and Prisma adapter setups.
- **Documentation:** Assisting in structuring and drafting clear README guides and API mapping tables.

---

## Getting started (local development)

### Prerequisites
- Node.js (recent LTS version)
- A PostgreSQL database (e.g., a free [Neon](https://neon.tech) project)

### 1. Clone the repository

```bash
git clone [https://github.com/Nick-Kosmidis/Todo-app.git](https://github.com/Nick-Kosmidis/Todo-app.git)
cd Todo-app
```

### 2. Set up the backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
JWT_SECRET="a-long-random-string"
```

You can generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Apply the database migrations and generate the Prisma client:

```bash
npx prisma migrate dev
npx prisma generate
```

Start the API:

```bash
npm run dev
```

It runs on `http://localhost:3000`. Check `http://localhost:3000/health`.

### 3. Set up the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`, sign up, and create your first list.

### Useful commands

| Where | Command | Purpose |
|---|---|---|
| backend | `npm run dev` | Run the API with auto-reload |
| backend | `npm run typecheck` | Type-check without building |
| backend | `npx prisma studio` | Browse the database in the browser |
| backend | `npx prisma migrate dev --name <name>` | Create and apply a migration locally |
| backend | `npx prisma migrate deploy` | Apply existing migrations (production) |
| frontend | `npm run dev` | Start the Vite dev server |
| frontend | `npm run build` | Type-check and create a production build |

---

## Environment variables

### Backend

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string (Neon), ending with `?sslmode=require` |
| `JWT_SECRET` | Yes | Secret used to sign tokens. The server refuses to start without it |
| `PORT` | No | Port for local development (default `3000`) |

### Frontend

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | In production | Base URL of the deployed backend, without a trailing `/`. Falls back to `http://localhost:3000` |

> `VITE_` variables are embedded in the browser bundle at build time, so only put public values there. Never put `DATABASE_URL` or `JWT_SECRET` in the frontend project.

---

## Deployment

The frontend and backend are deployed as **two separate Vercel projects** from the same repository.

### Backend project
1. Import the repository in Vercel and set the **Root Directory** to `backend`.
2. Vercel detects Express automatically. The app exports `app` as the default export and only calls `listen` when not running on Vercel.
3. Add the environment variables `DATABASE_URL` and `JWT_SECRET`.
4. The `postinstall` script runs `prisma generate` so the client exists during the build.
5. Verify the deployment at `https://<your-backend>/health`.

### Frontend project
1. Import the same repository with the **Root Directory** set to `frontend`.
2. Add `VITE_API_URL` pointing to the backend URL.
3. **Redeploy** after changing the variable, because Vite reads it at build time.

### Database migrations
Schema changes are applied to the Neon database with `npx prisma migrate dev` (development) or `npx prisma migrate deploy` (production). When a change adds required columns, deploy the backend and frontend together so they stay in sync.

### CORS
The backend only accepts requests from `http://localhost:5173` and the deployed frontend URL. If you use another domain, add it to the `origin` list in `backend/src/index.ts`.

---

## Security notes

- Passwords are hashed with bcrypt (10 salt rounds).
- JWTs are signed with a server-side secret and expire after 7 days.
- Every query that touches todos, subtasks or lists filters by the authenticated user, so one user cannot read or change another user's data, even by guessing ids.
- Secrets live in environment variables and are never committed. Make sure `.env` is in `.gitignore`.
- The token is stored in `localStorage`. This is simple but can be read by any script running on the page. An `httpOnly` cookie would be more robust for a production-grade app.

---

## Known limitations and roadmap

**Current limitations**
- Drag-and-drop order is not saved to the database. After a refresh, todos return to creation order. The `position` column already exists for this purpose.
- Lists cannot be renamed yet.
- There is no password reset, email verification, or rate limiting on the login route.
- Navigation uses in-app state, so the browser back button and direct links to a list do not work.
- There are no automated tests yet.
---
