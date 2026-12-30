import type { DatabaseSync } from 'node:sqlite'

export function readCompletedHabits(db: DatabaseSync, date: string) {
  return db.prepare('SELECT habit_id FROM habit_logs WHERE log_date = ? AND is_done = 1')
    .all(date).map((row) => Number(row.habit_id))
}
