import type { DatabaseSync } from 'node:sqlite'
import { z } from 'zod'
import type { HomeSummary } from '../src/shared/home'
import { getIsoWeekday } from '../src/shared/date.ts'
import { MEAL_KEYS } from '../src/shared/meals.ts'

export function readCompletedHabits(db: DatabaseSync, date: string) {
  return db.prepare('SELECT habit_id FROM habit_logs WHERE log_date = ? AND is_done = 1')
    .all(date).map((row) => Number(row.habit_id))
}

// 日ごとに最後の1件を抜粋。開いたときにその日の全件を取得する。
function recentDays(db: DatabaseSync, date: string, sameDay: boolean) {
  const rows = db.prepare(`
    SELECT e.log_date, substr(coalesce(nullif(nullif(trim(e.title), ''), '無題'),
      nullif(trim(e.content), ''), nullif(json_extract(n.notes, '$[0].what'), ''),
      nullif(trim(e.bullet_points), ''), nullif(trim(e.breakfast), ''),
      nullif(trim(e.lunch), ''), nullif(trim(e.dinner), ''), '無題'), 1, 80) AS preview
    FROM (
      SELECT max(id) AS id FROM entries
      WHERE log_date < ? AND (? = 0 OR substr(log_date, 6) = substr(?, 6))
      GROUP BY log_date ORDER BY log_date DESC LIMIT 3
    ) latest
    JOIN entries e ON latest.id = e.id
    LEFT JOIN entry_event_notes n ON n.entry_id = e.id
    ORDER BY e.log_date DESC
  `).all(date, Number(sameDay), date)
  return rows.map((row) => ({ date: String(row.log_date), preview: String(row.preview) }))
}

export function getHomeSummary(db: DatabaseSync, input: string): HomeSummary {
  const date = z.iso.date().parse(input)
  const counts = db.prepare(`
    SELECT (SELECT count(*) FROM entries WHERE log_date = ?) AS entries,
      EXISTS(SELECT 1 FROM diary_drafts WHERE log_date = ?) AS draft,
      (SELECT count(*) FROM quick_memos WHERE log_date = ?) AS memos,
      (SELECT count(*) FROM todos WHERE is_done = 0) AS todos,
      count(*) AS scheduled, count(l.habit_id) AS done
    FROM habit_schedules s
    LEFT JOIN habit_logs l ON s.habit_id = l.habit_id AND l.log_date = ? AND l.is_done = 1
    WHERE s.weekday = ?
  `).get(date, date, date, date, getIsoWeekday(date))!

  // 写真のみの記録を含め、同じ日に複数の日記があっても各食1回と数える。
  const meals = MEAL_KEYS.filter((meal) => db.prepare(`
    SELECT 1 FROM entries e WHERE e.log_date = ?
      AND (trim(e.${meal}) <> '' OR EXISTS (
        SELECT 1 FROM entry_meal_photos p WHERE p.entry_id = e.id AND p.meal = ?
      )) LIMIT 1
  `).get(date, meal))

  const drafts = db.prepare(`
    SELECT log_date, updated_at, substr(coalesce(
      nullif(trim(json_extract(data, '$.title')), ''),
      nullif(trim(json_extract(data, '$.content')), ''),
      nullif(json_extract(data, '$.eventNotes[0].what'), ''),
      nullif(trim(json_extract(data, '$.bulletPoints')), ''), '書きかけの日記'
    ), 1, 80) AS preview
    FROM diary_drafts ORDER BY updated_at DESC, rowid DESC LIMIT 3
  `).all().map((row) => ({
    date: String(row.log_date), preview: String(row.preview), updatedAt: String(row.updated_at),
  }))
  const memories = recentDays(db, date, true)

  return {
    date, meals, drafts,
    entryCount: Number(counts.entries),
    hasDraft: Boolean(counts.draft),
    memoCount: Number(counts.memos),
    openTodos: Number(counts.todos),
    scheduled: Number(counts.scheduled),
    done: Number(counts.done),
    onThisDay: memories.length > 0,
    memories: memories.length ? memories : recentDays(db, date, false),
  }
}
