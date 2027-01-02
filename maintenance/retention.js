// Shared by Pages and the scheduled Worker. All timestamps are Unix seconds.
export function maintenance(db) {
  return [
    db.prepare('CREATE TABLE IF NOT EXISTS crashes (received INTEGER NOT NULL, report TEXT NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS reports_by_time ON crashes(received)'),
    db.prepare('DELETE FROM crashes WHERE received <= unixepoch() - 2592000')
  ]
}

// No fetch handler or public maintenance route. Surface failures to Cron Events
// without returning SQL, database identifiers, exception details or report data.
export default {
  async scheduled(_event, env) {
    try {
      const db = env.REPORTS
      const results = await db.batch(maintenance(db))
      if (results.length === 3 && results.every(r => r.success)) return
    } catch {}
    throw new Error('Crash retention job failed')
  }
}
