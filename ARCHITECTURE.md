# Architecture

```text
Browser (React + Vite)
        |
        | JSON over HTTP (REST)
        v
Express API (Node.js)
   |        |          |
   |        |          +--> Background notification worker
   |        |                    |
   v        v                    v
SQLite: projects, stories, tasks, members, notifications, activity
```

## Request flow
1. React screens request dashboard and resource data from the Express API.
2. Express validates incoming data and performs SQL operations using prepared statements.
3. SQLite enforces foreign-key relationships. Project deletion cascades to stories and tasks; story deletion cascades to tasks; deleting a member unassigns their tasks.
4. Task creation or task status/assignment changes insert a notification job in the same database.
5. A server-side worker polls the queue and updates job state asynchronously.

## Main modules
- `client/src/App.jsx`: navigation, pages, forms, task board, and API calls.
- `client/src/style.css`: responsive application styles.
- `server/index.js`: REST endpoints and request validation.
- `server/db.js`: SQLite connection, schema, and demo seed.
- `server/worker.js`: persisted notification worker and retry logic.

## Deployment shape
For local evaluation, run Vite and Express as separate processes. In deployment, host the static client and Node API separately or configure a reverse proxy; persist the SQLite file on a durable disk. Do not deploy SQLite to an ephemeral filesystem if data must survive restarts.
