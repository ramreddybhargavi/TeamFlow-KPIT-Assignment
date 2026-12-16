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

TeamFlow uses a simple three-layer architecture:

- **Frontend:** React and Vite for the user interface.
- **Backend:** Node.js and Express for REST API operations.
- **Database:** SQLite for persistent storage.
- **Background Worker:** Processes notification jobs asynchronously using a persistent queue.

## Asynchronous Workflow

When a task is created or its status changes, a notification job is added to the SQLite queue. A background worker processes pending jobs and updates their status.

The queue tracks processing states and retry attempts. Failed jobs can be inspected for troubleshooting.

## Security Considerations

- Input validation on API requests.
- Parameterized database queries.
- Environment variables for configuration.
- Sensitive configuration files excluded through `.gitignore`.
- Authentication and role-based access control are future improvements.

## Future Improvements

- User authentication and role-based permissions.
- Real-time updates.
- Email and push notifications.
- Advanced reporting and analytics.
- Automated unit and integration testing.

## AI Usage

AI assistance was used for planning, implementation guidance, debugging, and documentation. The application was run and tested locally during development.
