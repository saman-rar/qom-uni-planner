# Qom University Course Planner

A Next.js course-planning application connected to the Behsatan University
Management System (`https://edu.qom.ac.ir`).

## Stack
- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS v4
- shadcn/ui-style component structure
- lucide-react icons
- RTL Persian UI

## Features
- Behsatan authentication with server-side cookie/session isolation
- Behsatan custom CAPTCHA display and refresh
- Server-side offered-course retrieval and mapping
- Course synchronization with duplicate prevention and change detection
- Course list with faculty/group filters and search
- Add/remove courses
- Weekly visual calendar from 07:00 to 19:00
- Schedule conflict warning
- Selected course chips and total unit count
- Exam schedule view
- Automatic conflict-free sample plan
- Dark/light theme toggle
- Responsive layout

## Run locally
```bash
npm install
npm run dev
```

Open http://localhost:3000

## Data and privacy
- University credentials are accepted only in memory while authenticating with
  Behsatan. They are never written to disk, logged, or returned to the client.
- Behsatan cookies, session IDs, and authentication tickets are kept in a
  per-attempt in-memory cookie jar on the server for the duration of one
  synchronization, then destroyed.
- Retrieved courses are stored per anonymous browser session in `.data/courses.json`
  (configurable via `QOM_DATA_DIR`). No username or password is stored there.
- All communication with Behsatan is performed server-side over HTTPS.

## API routes
- `POST /api/behsatan/attempts` — create a temporary attempt and fetch a CAPTCHA
- `POST /api/behsatan/attempts/:id/captcha` — refresh the attempt's CAPTCHA
- `POST /api/behsatan/attempts/:id/login` — authenticate with Behsatan
- `POST /api/behsatan/attempts/:id/courses` — retrieve, map, and persist courses
- `DELETE /api/behsatan/attempts/:id` — cancel and destroy an attempt
- `GET /api/courses` — read the current session's synchronized courses
