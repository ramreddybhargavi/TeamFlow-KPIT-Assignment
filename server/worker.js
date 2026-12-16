import { db } from './db.js';

// Lightweight in-process worker. Jobs are persisted before processing, so pending
// jobs survive a restart. A real delivery adapter can replace deliverNotification().
const deliverNotification = async (job) => {
  // Demo delivery: record successful in-app notification processing.
  if (!job.message) throw new Error('Notification message is empty');
};

let running = false;
export function startNotificationWorker() {
  const processQueue = async () => {
    if (running) return;
    running = true;
    try {
      const job = db.prepare(
        "SELECT * FROM notifications WHERE status IN ('pending','failed') AND retry_count < max_retries ORDER BY id LIMIT 1"
      ).get();
      if (!job) return;
      db.prepare("UPDATE notifications SET status='processing' WHERE id=?").run(job.id);
      try {
        await deliverNotification(job);
        db.prepare("UPDATE notifications SET status='completed', processed_at=CURRENT_TIMESTAMP, last_error=NULL WHERE id=?").run(job.id);
      } catch (error) {
        const retries = job.retry_count + 1;
        db.prepare("UPDATE notifications SET status=?, retry_count=?, last_error=? WHERE id=?")
          .run(retries >= job.max_retries ? 'failed' : 'pending', retries, String(error.message || error), job.id);
      }
    } finally { running = false; }
  };
  setInterval(processQueue, 1500);
  processQueue();
}
