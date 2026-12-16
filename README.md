# TeamFlow — Agile Project Management Tool

A small-team Agile workspace built with React, Vite, Express, and SQLite. It models the hierarchy **Project → User Story → Task**, includes a Kanban board, team assignment, dashboard metrics, and a persisted asynchronous notification queue.

## Requirements
- Node.js 20 or newer (Node 22 recommended)
- npm

## Run locally
From the project root:

```bash
npm run install:all
npm run dev
```

Open **http://localhost:5173**. The API runs at **http://localhost:4000**.

To run the production frontend build:
```bash
npm run build
npm start
```
The API is served separately; preview the built frontend with `npm run preview --prefix client`.

## Features
- Create, edit, and delete projects, user stories, tasks, and team members.
- Project → Story → Task foreign-key relationships.
- Task assignment, priority, due dates, and status.
- Kanban columns: To Do, In Progress, Done.
- Dashboard totals, completion percentage, overdue count, and activity feed.
- SQLite-backed notification queue with worker states and retry tracking.
- REST API with basic validation and consistent JSON errors.

## Data
SQLite database is created automatically at `server/data/teamflow.db` on first server start. Sample team members and a sample project/story/tasks are seeded once. Delete this file to reset the demo database.

## API
See [API_DOCUMENTATION.md](API_DOCUMENTATION.md). The backend base URL is `http://localhost:4000/api`.

## Notes
This is an internship assignment starter implementation. The notification worker demonstrates asynchronous persisted job processing for in-app notification records; it does not send email, SMS, or push notifications. Authentication and role-based access control are not implemented and should be added before production use.

## Architecture Overview

TeamFlow follows a simple three-layer architecture:

- **Frontend:** React and Vite provide the user interface for managing projects, stories, and tasks.
- **Backend:** Node.js and Express expose REST APIs to handle business logic and data operations.
- **Database:** SQLite stores projects, user stories, tasks, team members, notifications, and activity records.
- **Background Worker:** Processes queued notification jobs asynchronously without blocking the main API request.

## Asynchronous Workflow

When a task is created or its status changes, the backend adds a notification job to the persistent SQLite queue. A background worker processes pending jobs and updates their status.

The queue tracks job states and retry attempts. If processing fails, the worker can retry the job up to the configured limit. Failed jobs can be retained for inspection.

## Security Considerations

- Backend input validation.
- Parameterized database queries.
- Environment variables for configuration.
- Sensitive configuration files excluded through `.gitignore`.
- Authentication and role-based access control are future improvements.

## Future Improvements

- User authentication and role-based permissions.
- Real-time updates using WebSockets.
- Email and push notifications.
- Advanced reporting and analytics.
- Automated unit and integration testing.

## AI Usage

AI assistance was used during development for planning, implementation guidance, debugging, and documentation. The application was run and tested locally, and the implementation was reviewed and adjusted during development.
