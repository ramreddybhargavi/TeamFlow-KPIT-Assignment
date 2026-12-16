import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(here, 'data');
fs.mkdirSync(dataDir, { recursive: true });
export const db = new Database(path.join(dataDir, 'teamflow.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'Member',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active',
  start_date TEXT,
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS stories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  acceptance_criteria TEXT DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'Medium',
  status TEXT NOT NULL DEFAULT 'To Do',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  assignee_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'Medium',
  status TEXT NOT NULL DEFAULT 'To Do',
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  retry_count INTEGER NOT NULL DEFAULT 0,
  max_retries INTEGER NOT NULL DEFAULT 3,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at TEXT
);
CREATE TABLE IF NOT EXISTS activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);

const count = db.prepare('SELECT COUNT(*) AS n FROM members').get().n;
if (count === 0) {
  const addMember = db.prepare('INSERT INTO members(name,email,role) VALUES(?,?,?)');
  addMember.run('Alex Morgan', 'alex@example.com', 'Project Lead');
  addMember.run('Sam Lee', 'sam@example.com', 'Developer');
  addMember.run('Jordan Patel', 'jordan@example.com', 'QA Engineer');
}
if (db.prepare('SELECT COUNT(*) AS n FROM projects').get().n === 0) {
  const p = db.prepare('INSERT INTO projects(name,description,status,start_date,due_date) VALUES(?,?,?,?,?)');
  const project = p.run('Website Redesign', 'Refresh the customer-facing website and improve usability.', 'Active', '2026-12-01', '2027-01-30');
  const s = db.prepare('INSERT INTO stories(project_id,title,description,acceptance_criteria,priority,status) VALUES(?,?,?,?,?,?)');
  const story = s.run(project.lastInsertRowid, 'As a visitor, I can explore services', 'Create a clear services overview.', 'Services are grouped and readable on desktop and mobile.', 'High', 'In Progress');
  const t = db.prepare('INSERT INTO tasks(story_id,title,description,assignee_id,priority,status,due_date) VALUES(?,?,?,?,?,?,?)');
  t.run(story.lastInsertRowid, 'Create services page layout', 'Build responsive page sections.', 2, 'High', 'In Progress', '2026-12-22');
  t.run(story.lastInsertRowid, 'Review mobile layout', 'Check key breakpoints.', 3, 'Medium', 'To Do', '2026-12-24');
  db.prepare('INSERT INTO activity(message) VALUES(?)').run('Sample project and tasks created');
}
