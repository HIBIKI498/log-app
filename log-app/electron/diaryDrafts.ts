import type { DatabaseSync } from 'node:sqlite'
import { z } from 'zod'
import type { DiaryDraftData, DiaryDraftResult, DiaryDraftWrite } from '../src/shared/diaryDraft'
import { MEAL_KEYS, PHOTO_PREFIX, type Meal, type MealPhotos } from '../src/shared/meals.ts'
import { getTodayString } from '../src/shared/date.ts'

const score = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).nullable()
const ids = z.array(z.number().int().positive())
const draftSchema: z.ZodType<DiaryDraftData> = z.object({
  title: z.string(),
  content: z.string(),
  tags: z.string(),
  selectedFixedTagIds: ids,
  eventNotes: z.array(z.object({
    quickMemoId: z.number().int().positive().optional(),
    what: z.string(), when: z.string(), where: z.string(),
    who: z.string(), why: z.string(), how: z.string(),
  })),
  bulletPoints: z.string(),
  meals: z.object({ breakfast: z.string(), lunch: z.string(), dinner: z.string() }),
  moodScore: score,
  conditionScore: score,
  checkedHabitIds: ids,
  uncheckedHabitIds: ids.optional(),
  albumIds: ids.optional(),
})

export function createDraftTables(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS diary_drafts (
      log_date TEXT PRIMARY KEY,
      data TEXT NOT NULL CHECK (json_valid(data)),
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS diary_draft_photos (
      log_date TEXT NOT NULL REFERENCES diary_drafts(log_date) ON DELETE CASCADE,
      meal TEXT NOT NULL CHECK (meal IN ('breakfast', 'lunch', 'dinner')),
      jpeg BLOB NOT NULL,
      PRIMARY KEY (log_date, meal)
    );
  `)
}

export function readDiaryDraft(db: DatabaseSync, requestedDate?: string): DiaryDraftResult {
  const dates = db.prepare('SELECT log_date FROM diary_drafts ORDER BY updated_at DESC, rowid DESC')
    .all().map((row) => String(row.log_date))
  const date = z.iso.date().parse(requestedDate ?? dates[0] ?? getTodayString())
  const row = db.prepare('SELECT data, updated_at FROM diary_drafts WHERE log_date = ?').get(date)
  const photos: MealPhotos = {}
  if (row) {
    const images = db.prepare('SELECT meal, jpeg FROM diary_draft_photos WHERE log_date = ?').all(date)
    for (const image of images) {
      photos[image.meal as Meal] = PHOTO_PREFIX + Buffer.from(image.jpeg as Uint8Array).toString('base64')
    }
  }
  return {
    date, dates, photos,
    data: row ? draftSchema.parse(JSON.parse(String(row.data))) : null,
    updatedAt: row ? String(row.updated_at) : null,
  }
}

export function writeDiaryDraft(
  db: DatabaseSync,
  input: DiaryDraftWrite,
  decodePhoto: (photo: string) => Buffer,
) {
  const date = z.iso.date().parse(input.date)
  if (input.data === null) {
    db.prepare('DELETE FROM diary_drafts WHERE log_date = ?').run(date)
    return null
  }

  const data = JSON.stringify(draftSchema.parse(input.data))
  const updatedAt = new Date().toISOString()
  db.exec('BEGIN')
  try {
    db.prepare(`
      INSERT INTO diary_drafts (log_date, data, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(log_date) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at
    `).run(date, data, updatedAt)

    // 写真は全食分のスナップショット。本文だけの変更では画像を再変換・再保存しない。
    if (input.photos) {
      db.prepare('DELETE FROM diary_draft_photos WHERE log_date = ?').run(date)
      const insert = db.prepare('INSERT INTO diary_draft_photos (log_date, meal, jpeg) VALUES (?, ?, ?)')
      for (const meal of MEAL_KEYS) {
        const photo = input.photos[meal]
        if (photo) insert.run(date, meal, decodePhoto(photo))
      }
    }
    db.exec('COMMIT')
    return updatedAt
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
