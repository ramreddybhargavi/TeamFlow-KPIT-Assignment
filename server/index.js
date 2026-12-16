import express from 'express';
import cors from 'cors';
import { db } from './db.js';
import { startNotificationWorker } from './worker.js';

const app = express();
const PORT = process.env.PORT || 4000;
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: '1mb' }));

const wrap = (fn) => (req, res) => {
  try { fn(req, res); } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error' }); }
};
const validText = (v) => typeof v === 'string' && v.trim().length > 0;
const activity = (message) => db.prepare('INSERT INTO activity(message) VALUES(?)').run(message);
const enqueue = (taskId, message) => db.prepare(
  "INSERT INTO notifications(task_id,message,status) VALUES(?,?,'pending')"
).run(taskId, message);

app.get('/api/health', (req,res) => res.json({ status:'ok', service:'TeamFlow API' }));
app.get('/api/dashboard', wrap((req,res) => {
  const projects = db.prepare('SELECT COUNT(*) n FROM projects').get().n;
  const tasks = db.prepare('SELECT COUNT(*) n FROM tasks').get().n;
  const done = db.prepare("SELECT COUNT(*) n FROM tasks WHERE status='Done'").get().n;
  const overdue = db.prepare("SELECT COUNT(*) n FROM tasks WHERE due_date IS NOT NULL AND due_date < date('now') AND status!='Done'").get().n;
  const recent = db.prepare('SELECT * FROM activity ORDER BY id DESC LIMIT 6').all();
  res.json({ projects, tasks, done, pending: tasks-done, overdue, progress: tasks ? Math.round(done/tasks*100) : 0, recent });
}));

app.get('/api/projects', wrap((req,res) => {
  res.json(db.prepare(`SELECT p.*, (SELECT COUNT(*) FROM stories s WHERE s.project_id=p.id) story_count,
    (SELECT COUNT(*) FROM tasks t JOIN stories s ON s.id=t.story_id WHERE s.project_id=p.id) task_count,
    (SELECT COUNT(*) FROM tasks t JOIN stories s ON s.id=t.story_id WHERE s.project_id=p.id AND t.status='Done') done_count
    FROM projects p ORDER BY p.id DESC`).all());
}));
app.post('/api/projects', wrap((req,res) => {
  const {name,description='',status='Active',start_date=null,due_date=null}=req.body;
  if (!validText(name)) return res.status(400).json({error:'Project name is required'});
  const r=db.prepare('INSERT INTO projects(name,description,status,start_date,due_date) VALUES(?,?,?,?,?)').run(name.trim(),description,status,start_date,due_date);
  activity(`Project created: ${name.trim()}`); res.status(201).json(db.prepare('SELECT * FROM projects WHERE id=?').get(r.lastInsertRowid));
}));
app.put('/api/projects/:id', wrap((req,res) => {
  const {name,description='',status='Active',start_date=null,due_date=null}=req.body;
  if (!validText(name)) return res.status(400).json({error:'Project name is required'});
  const r=db.prepare('UPDATE projects SET name=?,description=?,status=?,start_date=?,due_date=? WHERE id=?').run(name.trim(),description,status,start_date,due_date,req.params.id);
  if (!r.changes) return res.status(404).json({error:'Project not found'});
  activity(`Project updated: ${name.trim()}`); res.json({success:true});
}));
app.delete('/api/projects/:id', wrap((req,res) => {
  const r=db.prepare('DELETE FROM projects WHERE id=?').run(req.params.id);
  if (!r.changes) return res.status(404).json({error:'Project not found'});
  activity('Project deleted'); res.json({success:true});
}));

app.get('/api/stories', wrap((req,res) => {
  const sql=`SELECT s.*,p.name project_name FROM stories s JOIN projects p ON p.id=s.project_id ORDER BY s.id DESC`;
  res.json(db.prepare(sql).all());
}));
app.post('/api/stories', wrap((req,res) => {
  const {project_id,title,description='',acceptance_criteria='',priority='Medium',status='To Do'}=req.body;
  if (!project_id || !validText(title)) return res.status(400).json({error:'Project and story title are required'});
  const r=db.prepare('INSERT INTO stories(project_id,title,description,acceptance_criteria,priority,status) VALUES(?,?,?,?,?,?)').run(project_id,title.trim(),description,acceptance_criteria,priority,status);
  activity(`User story created: ${title.trim()}`); res.status(201).json({id:r.lastInsertRowid});
}));
app.put('/api/stories/:id', wrap((req,res) => {
  const {project_id,title,description='',acceptance_criteria='',priority='Medium',status='To Do'}=req.body;
  if (!project_id || !validText(title)) return res.status(400).json({error:'Project and story title are required'});
  const r=db.prepare('UPDATE stories SET project_id=?,title=?,description=?,acceptance_criteria=?,priority=?,status=? WHERE id=?').run(project_id,title.trim(),description,acceptance_criteria,priority,status,req.params.id);
  if (!r.changes) return res.status(404).json({error:'Story not found'});
  activity(`User story updated: ${title.trim()}`); res.json({success:true});
}));
app.delete('/api/stories/:id', wrap((req,res) => {
  const r=db.prepare('DELETE FROM stories WHERE id=?').run(req.params.id);
  if (!r.changes) return res.status(404).json({error:'Story not found'});
  activity('User story deleted'); res.json({success:true});
}));

app.get('/api/tasks', wrap((req,res) => {
  res.json(db.prepare(`SELECT t.*,s.title story_title,p.name project_name,m.name assignee_name
    FROM tasks t JOIN stories s ON s.id=t.story_id JOIN projects p ON p.id=s.project_id
    LEFT JOIN members m ON m.id=t.assignee_id ORDER BY t.id DESC`).all());
}));
app.post('/api/tasks', wrap((req,res) => {
  const {story_id,title,description='',assignee_id=null,priority='Medium',status='To Do',due_date=null}=req.body;
  if (!story_id || !validText(title)) return res.status(400).json({error:'Story and task title are required'});
  const r=db.prepare('INSERT INTO tasks(story_id,title,description,assignee_id,priority,status,due_date) VALUES(?,?,?,?,?,?,?)').run(story_id,title.trim(),description,assignee_id||null,priority,status,due_date);
  enqueue(r.lastInsertRowid, `Task created: ${title.trim()}`);
  activity(`Task created: ${title.trim()}`); res.status(201).json({id:r.lastInsertRowid});
}));
app.put('/api/tasks/:id', wrap((req,res) => {
  const {story_id,title,description='',assignee_id=null,priority='Medium',status='To Do',due_date=null}=req.body;
  if (!story_id || !validText(title)) return res.status(400).json({error:'Story and task title are required'});
  const old=db.prepare('SELECT status,assignee_id FROM tasks WHERE id=?').get(req.params.id);
  if (!old) return res.status(404).json({error:'Task not found'});
  db.prepare('UPDATE tasks SET story_id=?,title=?,description=?,assignee_id=?,priority=?,status=?,due_date=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(story_id,title.trim(),description,assignee_id||null,priority,status,due_date,req.params.id);
  if (old.status!==status || old.assignee_id!==(assignee_id||null)) enqueue(Number(req.params.id), `Task updated: ${title.trim()} — ${status}`);
  activity(`Task updated: ${title.trim()}`); res.json({success:true});
}));
app.patch('/api/tasks/:id/status', wrap((req,res) => {
  const {status}=req.body;
  if (!['To Do','In Progress','Done'].includes(status)) return res.status(400).json({error:'Invalid task status'});
  const task=db.prepare('SELECT title FROM tasks WHERE id=?').get(req.params.id);
  if (!task) return res.status(404).json({error:'Task not found'});
  db.prepare('UPDATE tasks SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(status,req.params.id);
  enqueue(Number(req.params.id), `Task status changed: ${task.title} — ${status}`);
  activity(`Task moved to ${status}: ${task.title}`); res.json({success:true});
}));
app.delete('/api/tasks/:id', wrap((req,res) => {
  const r=db.prepare('DELETE FROM tasks WHERE id=?').run(req.params.id);
  if (!r.changes) return res.status(404).json({error:'Task not found'});
  activity('Task deleted'); res.json({success:true});
}));

app.get('/api/members', wrap((req,res) => res.json(db.prepare('SELECT * FROM members ORDER BY name').all())));
app.post('/api/members', wrap((req,res) => {
  const {name,email,role='Member'}=req.body;
  if (!validText(name) || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email||'')) return res.status(400).json({error:'Valid name and email are required'});
  try { const r=db.prepare('INSERT INTO members(name,email,role) VALUES(?,?,?)').run(name.trim(),email.trim(),role); activity(`Team member added: ${name.trim()}`); res.status(201).json({id:r.lastInsertRowid}); }
  catch { res.status(409).json({error:'Email already exists'}); }
}));
app.delete('/api/members/:id', wrap((req,res) => {
  const r=db.prepare('DELETE FROM members WHERE id=?').run(req.params.id);
  if (!r.changes) return res.status(404).json({error:'Member not found'});
  res.json({success:true});
}));
app.get('/api/notifications', wrap((req,res) => res.json(db.prepare('SELECT * FROM notifications ORDER BY id DESC LIMIT 100').all())));
app.get('/api/activity', wrap((req,res) => res.json(db.prepare('SELECT * FROM activity ORDER BY id DESC LIMIT 30').all())));

app.use((err,req,res,next) => { console.error(err); res.status(500).json({error:'Unexpected server error'}); });
app.listen(PORT, () => { console.log(`TeamFlow API running at http://localhost:${PORT}`); startNotificationWorker(); });
