# Design Decisions and Trade-offs

1. **React + Vite**: quick feedback during development and a simple component-based frontend.
2. **Express REST API**: clear resource-oriented endpoints and easy manual testing.
3. **SQLite**: zero-configuration persistent relational database suitable for a small local team and assignment demonstration.
4. **Normalized hierarchy**: projects, stories, and tasks are separate tables with foreign keys rather than storing nested JSON.
5. **In-process worker**: a small polling worker avoids external queue infrastructure and demonstrates asynchronous processing. It is appropriate for a single-process demo, not high-throughput production.
6. **In-app notification records**: the worker records successful processing in the queue. A real delivery adapter (email/push) can be integrated later.
7. **Polling refresh**: the client refreshes data periodically to keep the demo simple; production could use Server-Sent Events or WebSockets.
