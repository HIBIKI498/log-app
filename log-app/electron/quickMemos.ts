import type { DatabaseSync } from 'node:sqlite'
import { z } from 'zod'
import type { QuickMemoInput, QuickMemoList } from '../src/shared/quickMemos'

const memoId = z.number().int().positive()
const memoInput = z.object({
  id: memoId.optional(),
  date: z.iso.date(),
  time: z.iso.time({ precision: -1 }).optional(),
  text: z.string().trim().min(1).max(1000),
})

export function createQuickMemoTable(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS quick_memos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      log_date TEXT NOT NULL,
      memo_time TEXT NOT NULL,
      text TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS quick_memos_by_day ON quick_memos(log_date, memo_time);
  `)
}

export function listQuickMemos(db: DatabaseSync, date: string): QuickMemoList {
  z.iso.date().parse(date)
  const dates = db.prepare('SELECT DISTINCT log_date FROM quick_memos ORDER BY log_date DESC')
    .all().map((row) => String(row.log_date))
  if (!dates.includes(date)) return { dates, memos: [] }

  // 履歴の編集・削除も反映するため、保存済みかどうかは出来事から判定する。
  const rows = db.prepare(`
    SELECT id, memo_time, text, id IN (
      SELECT json_extract(note.value, '$.quickMemoId')
      FROM entries e
      JOIN entry_event_notes en ON en.entry_id = e.id
      JOIN json_each(en.notes) note
      WHERE e.log_date = ?
    ) AS in_diary
    FROM quick_memos WHERE log_date = ? ORDER BY memo_time, id
  `).all(date, date)

  return {
    dates,
    memos: rows.map((row) => ({
      id: Number(row.id), time: String(row.memo_time), text: String(row.text), inDiary: Boolean(row.in_diary),
    })),
  }
}

export function saveQuickMemo(db: DatabaseSync, input: QuickMemoInput) {
  const { id, date, text, time } = memoInput.parse(input)
  if (id !== undefined) {
    const result = db.prepare(`
      UPDATE quick_memos SET memo_time = COALESCE(?, memo_time), text = ?
      WHERE id = ? AND log_date = ?
    `).run(time ?? null, text, id, date)
    if (!result.changes) throw new Error('編集するメモが見つかりません。')
    return id
  }

  const now = new Date()
  const localTime = [now.getHours(), now.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':')
  const result = db.prepare('INSERT INTO quick_memos (log_date, memo_time, text) VALUES (?, ?, ?)')
    .run(date, time ?? localTime, text)
  return Number(result.lastInsertRowid)
}

export function deleteQuickMemo(db: DatabaseSync, id: number) {
  db.prepare('DELETE FROM quick_memos WHERE id = ?').run(memoId.parse(id))
}
