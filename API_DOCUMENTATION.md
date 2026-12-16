# REST API Documentation

Base URL: `http://localhost:4000/api`  
Content type: `application/json`

## Health and dashboard
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API health check |
| GET | `/dashboard` | Summary counts, progress, recent activity |

## Projects
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/projects` | List projects with story/task counts |
| POST | `/projects` | Create project |
| PUT | `/projects/:id` | Update project |
| DELETE | `/projects/:id` | Delete project and child stories/tasks |

Create/update body:
```json
{"name":"Mobile App","description":"Build the app","status":"Active","start_date":"2026-12-01","due_date":"2027-01-30"}
```

## User stories
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/stories` | List stories with project names |
| POST | `/stories` | Create story |
| PUT | `/stories/:id` | Update story |
| DELETE | `/stories/:id` | Delete story and child tasks |

Body:
```json
{"project_id":1,"title":"As a user, I can sign in","description":"Sign-in flow","acceptance_criteria":"Valid credentials open dashboard","priority":"High","status":"To Do"}
```

## Tasks
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/tasks` | List tasks with story, project, and assignee |
| POST | `/tasks` | Create task and enqueue notification |
| PUT | `/tasks/:id` | Update task; enqueue notification if assignment/status changed |
| PATCH | `/tasks/:id/status` | Change task status and enqueue notification |
| DELETE | `/tasks/:id` | Delete task |

Body:
```json
{"story_id":1,"title":"Implement sign-in form","description":"Add client form","assignee_id":2,"priority":"High","status":"To Do","due_date":"2026-12-28"}
```
Status update:
```json
{"status":"In Progress"}
```

## Team members
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/members` | List team members |
| POST | `/members` | Add member |
| DELETE | `/members/:id` | Remove member |

Body:
```json
{"name":"Taylor Kim","email":"taylor@example.com","role":"Developer"}
```

## Notifications and activity
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/notifications` | Latest notification jobs and retry metadata |
| GET | `/activity` | Latest activity records |

## Error responses
Validation errors use HTTP `400`; missing records use `404`; duplicate member email uses `409`; unexpected server errors use `500`.
