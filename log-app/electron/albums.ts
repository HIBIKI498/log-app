import type { DatabaseSync } from 'node:sqlite'
import { z } from 'zod'
import {
  ALBUM_COLORS, ALBUM_NAME_LIMIT, type AlbumChange, type AlbumInput, type DiaryAlbum,
} from '../src/shared/albums.ts'

const id = z.number().int().positive()
const coverColor = z.enum(ALBUM_COLORS)
const albumInput = z.object({
  id: id.optional(),
  entryId: id.optional(),
  name: z.string().trim().min(1).max(ALBUM_NAME_LIMIT),
  color: coverColor,
})
const membership = z.object({
  albumId: id,
  action: z.enum(['add', 'remove']),
  entryIds: z.array(id).min(1),
})

export function createAlbumTables(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS albums (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS album_entries (
      album_id INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
      entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
      PRIMARY KEY (album_id, entry_id)
    );
    CREATE INDEX IF NOT EXISTS album_entries_by_entry ON album_entries(entry_id);
  `)
}

// 件数と期間は日記の編集・削除に合わせて変わるため、一覧を開くたびに集計する。
export function listAlbums(db: DatabaseSync, entryId?: number): DiaryAlbum[] {
  const rows = db.prepare(`
    SELECT a.id, a.name, a.color, count(e.id) AS count,
      min(e.log_date) AS firstDate, max(e.log_date) AS lastDate,
      max(e.id = ?) AS containsEntry
    FROM albums a
    LEFT JOIN album_entries ae ON ae.album_id = a.id
    LEFT JOIN entries e ON e.id = ae.entry_id
    GROUP BY a.id
    ORDER BY a.id DESC
  `).all(id.optional().parse(entryId) ?? null)
  return rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name),
    color: coverColor.parse(row.color),
    count: Number(row.count),
    firstDate: row.firstDate as string | null,
    lastDate: row.lastDate as string | null,
    containsEntry: Boolean(row.containsEntry),
  }))
}

function transaction<T>(db: DatabaseSync, write: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = write()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

// 同名の場合は null を返し、画面で名前を修正できるようにする。
export function saveAlbum(db: DatabaseSync, input: AlbumInput) {
  const { id: albumId, name, color, entryId } = albumInput.parse(input)
  return transaction(db, () => {
    if (db.prepare('SELECT 1 FROM albums WHERE name = ? AND id <> ?').get(name, albumId ?? 0)) {
      return null
    }
    if (albumId !== undefined) {
      const update = db.prepare('UPDATE albums SET name = ?, color = ? WHERE id = ?')
      if (!update.run(name, color, albumId).changes) throw new Error('アルバムが見つかりません。')
      return albumId
    }
    const result = db.prepare('INSERT INTO albums (name, color) VALUES (?, ?)').run(name, color)
    const newId = Number(result.lastInsertRowid)
    if (entryId !== undefined) {
      db.prepare('INSERT INTO album_entries (album_id, entry_id) VALUES (?, ?)').run(newId, entryId)
    }
    return newId
  })
}

export function changeAlbumEntries(db: DatabaseSync, input: AlbumChange) {
  const { albumId, action, entryIds } = membership.parse(input)
  return transaction(db, () => {
    const statement = db.prepare(action === 'add'
      ? 'INSERT INTO album_entries (album_id, entry_id) VALUES (?, ?) ON CONFLICT DO NOTHING'
      : 'DELETE FROM album_entries WHERE album_id = ? AND entry_id = ?')
    let count = 0
    for (const entryId of entryIds) count += Number(statement.run(albumId, entryId).changes)
    return count
  })
}

export function deleteAlbum(db: DatabaseSync, albumId: number) {
  db.prepare('DELETE FROM albums WHERE id = ?').run(id.parse(albumId))
}
