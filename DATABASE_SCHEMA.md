# Database Schema

All tables use SQLite. Foreign keys are enabled.

| Table | Important columns | Relationships |
|---|---|---|
| `projects` | id PK, name, description, status, start_date, due_date, created_at | Parent of stories |
| `stories` | id PK, project_id FK, title, description, acceptance_criteria, priority, status | Belongs to project; parent of tasks |
| `tasks` | id PK, story_id FK, title, description, assignee_id FK, priority, status, due_date, created_at, updated_at | Belongs to story; optionally assigned to member |
| `members` | id PK, name, email UNIQUE, role, created_at | Can be assigned many tasks |
| `notifications` | id PK, task_id FK nullable, message, status, retry_count, max_retries, last_error, created_at, processed_at | Optional reference to task |
| `activity` | id PK, message, created_at | Activity stream |

## Relationship summary
- One project has many stories (`stories.project_id`).
- One story has many tasks (`tasks.story_id`).
- One member can be assigned many tasks (`tasks.assignee_id`).
- One task can generate many notification jobs (`notifications.task_id`).

Deleting a project cascades to stories and tasks. Deleting a story cascades to tasks. Deleting a member sets task assignee to `NULL`. Notification task references are set to `NULL` when a task is deleted.
