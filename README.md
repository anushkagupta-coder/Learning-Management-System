# College Connect — Full-Stack Student Management & Learning Ecosystem

Built module-by-module following the College Connect blueprint using:
- **Backend:** Java 21+ / Spring Boot 4.1.0 (Modular Monolith), Spring Security + JWT (RBAC), Spring Data JPA, Apache PDFBox 3.0.4, PostgreSQL (plus H2 `dev` profile)
- **Frontend:** React 18, Vite, Tailwind CSS v4, Motion, TanStack Query, Axios, Lucide React

## What is Implemented

1. **Foundation, `.env` Configuration & Zero Dummy Data**
   - Private credentials (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, optional `GEMINI_API_KEY`) live in `.env` (see `.env.example`).
   - Startup creates only system roles (`ROLE_STUDENT`, `ROLE_ADMIN`, `ROLE_FACULTY`) and the initial `.env` Admin account—no dummy students, subjects, or papers are seeded.
   - **Role-Based Portals:** Student, Faculty / Content Manager, and Admin portals with self-service profile & password management, Admin Student/Faculty directory, Platform Analytics, and Audit Logs.
2. **Module 1: Previous Year Question Papers (`MOD_01`)**
   - Search, cascading filters (`Department → Semester → Subject → Academic Year → Category`), in-modal PDF preview, PDF download, and private bookmarks.
3. **Module 2: Calendar & Timetable (`MOD_02`)**
   - Monthly & Weekly calendar views, event type/department filters, upcoming reminders, Today's Classes, and Weekly Timetable grid with Cancelled/Rescheduled alerts.
4. **Module 3: Learning Streaks & Gamification (`MOD_03`)**
   - Meaningful activity logging, daily goals, 30-day streak calendar, weekly XP chart, levels, and admin-managed achievement badges.
5. **Module 4: Placement Preparation (`MOD_04`)**
   - Placement News & Drives, Prep Resources (with private bookmarks & study XP logging), and interactive game-like Career Roadmaps with level reordering, enrollment, sequential level unlocking, and skill completions.
6. **Module 5: Community & Doubt-Solving Forum (`MOD_05`)**
   - Subject-tagged doubts, anonymous posting with identity protection, replies, upvotes, accepted answers / mark solved, private bookmarks, content reporting, and admin moderation/restrictions.
7. **Module 6: Notes Library + Async AI Notes Assistant (`MOD_06`)**
   - PDF study notes with folder-organized bookmarks and asynchronous background AI jobs (`SUMMARY`, `QUIZ`, `ASK_NOTES` with page citations, `FLASHCARDS`, `IMPORTANT_QUESTIONS`) powered by Gemini when `GEMINI_API_KEY` is configured or the local PDFBox grounded analyzer by default.
8. **Module 7: News & Updates (`MOD_07`)**
   - Centralized feed across 9 categories with banner image uploads, external links, pinning, private bookmarks, and scheduled announcements.
9. **Module 8: Mock Tests (`MOD_08`)**
   - Timed MCQ assessments with live countdown, question palette, automatic grading & explanations, private attempt history, and aggregate admin analytics.
10. **Module 10: Campus Events (`MOD_10`)**
    - Campus event discovery, seat limits, registration deadlines, student RSVPs, and admin attendee rosters.

## Running Locally

### 1. Configure `.env`
Copy `.env.example` to `.env` and set your PostgreSQL credentials, `JWT_SECRET`, initial `ADMIN_EMAIL` / `ADMIN_PASSWORD`, and optional `GEMINI_API_KEY`.

### 2. Start PostgreSQL & Backend
```bash
docker compose up -d
cd backend
mvn spring-boot:run
```
*(Or for quick local dev without Postgres: `mvn spring-boot:run -Dspring-boot.run.profiles=dev`)*

### 3. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Sign in via **Admin** using your `.env` admin credentials to set up departments, subjects, faculty, and content.

## Verification Commands
```bash
# Backend integration tests
cd backend && mvn test

# Frontend unit tests & production build
cd frontend && npm test && npm run build
```
