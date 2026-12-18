# College Connect — Modules 1 & 2

Built module-by-module following the College Connect blueprint using:
- **Backend:** Java 21+ / Spring Boot 4.1.0 (Modular Monolith), Spring Security + JWT (RBAC), Spring Data JPA, PostgreSQL
- **Frontend:** React 18, Vite, Tailwind CSS v4, Motion, TanStack Query, Axios, Lucide React

## What is Implemented

1. **Foundation, `.env` Configuration & Zero Dummy Data**
   - Private credentials (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) live in `.env` (see `.env.example`), imported automatically by Spring Boot and Docker Compose.
   - Startup creates only system roles and the initial `.env` Admin account—no dummy students, subjects, or papers are seeded.
   - **Admin Academic Setup:** Admin creates/deletes Departments, Semesters, Subjects, Academic Years, and Exam Paper Categories directly in the Admin Portal.
2. **Module 1: Previous Year Question Papers**
   - **Student:** Search, filter (`Department → Semester → Subject → Academic Year → Category`), in-modal PDF preview, PDF download, and private bookmarks.
   - **Admin:** Upload PDFs (magic-byte validated), edit metadata, replace/delete papers, and review audit logs.
3. **Module 2: Calendar & Timetable**
   - **Student:** Monthly & Weekly calendar views, event type/department filters, upcoming reminders, Today's Classes, and Weekly Timetable grid with Cancelled/Rescheduled alerts.
   - **Admin:** Publish/edit/delete Calendar events (Exams, Assignments, Holidays, Workshops, Placement Drives, Mock Tests, Deadlines) and create/edit/reschedule/cancel Timetable slots.

## Running Locally

### 1. Configure `.env`
Update `.env` at the repository root with your PostgreSQL credentials, `JWT_SECRET`, and initial `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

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
Open `http://localhost:5173`. Sign in via **Admin Portal** with your `.env` admin credentials to set up departments, subjects, papers, calendar events, and timetables.
