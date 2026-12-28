import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import {
  changeAlbumEntries, createAlbumTables, deleteAlbum, listAlbums, saveAlbum,
} from '../electron/albums.ts'

function database(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE entries (id INTEGER PRIMARY KEY, log_date TEXT NOT NULL);
    INSERT INTO entries VALUES (1,'2026-04-05'), (2,'2026-04-03'), (3,'2026-04-03');
  `)
  createAlbumTables(db)
  return db
}

const trip = { name: '京都旅行', color: 'green' }
const add = (db, albumId, ...entryIds) => changeAlbumEntries(db, { albumId, entryIds, action: 'add' })

test('名前は前後の空白を除いて重複を防ぎ、名前と表紙を変更できる', (t) => {
  const db = database(t)
  const id = saveAlbum(db, trip)
  assert.equal(saveAlbum(db, { ...trip, name: ' 京都旅行　' }), null)
  assert.throws(() => saveAlbum(db, { ...trip, name: '　' }))
  assert.throws(() => saveAlbum(db, { ...trip, color: 'invalid' }))
  const second = saveAlbum(db, { name: 'おでかけ', color: 'blue' })
  assert.equal(saveAlbum(db, { id: second, ...trip }), null)
  assert.equal(saveAlbum(db, { id, name: '春の京都', color: 'pink' }), id)
  assert.deepEqual(listAlbums(db)[1], {
    id, name: '春の京都', color: 'pink', count: 0,
    firstDate: null, lastDate: null, containsEntry: false,
  })
})

test('同日の複数の日記や複数のアルバムに対応し、同じ組み合わせは一度だけ数える', (t) => {
  const db = database(t)
  const id = saveAlbum(db, { ...trip, entryId: 1 })
  saveAlbum(db, { name: '友だち', color: 'orange', entryId: 1 })
  assert.equal(add(db, id, 1, 2, 2, 3), 2)
  createAlbumTables(db)
  assert.ok(listAlbums(db, 1).every((album) => album.containsEntry))
  assert.equal(listAlbums(db, 2)[0].containsEntry, false)
  const album = listAlbums(db)[1]
  assert.equal(album.count, 3)
  assert.equal(album.firstDate, '2026-04-03')
  assert.equal(album.lastDate, '2026-04-05')
  db.exec("UPDATE entries SET log_date = '2026-04-10' WHERE id = 2")
  assert.equal(listAlbums(db)[1].lastDate, '2026-04-10')
})

test('無効な日記が混ざった一括追加や作成は途中まで保存しない', (t) => {
  const db = database(t)
  assert.throws(() => saveAlbum(db, { ...trip, entryId: 99 }))
  assert.deepEqual(listAlbums(db), [])
  const id = saveAlbum(db, trip)
  assert.throws(() => add(db, id, 1, 99))
  assert.equal(listAlbums(db)[0].count, 0)
  assert.throws(() => add(db, 99, 1))
})

test('取り外しとアルバム削除は元の日記を残し、日記の削除は対応関係だけを消す', (t) => {
  const db = database(t)
  const id = saveAlbum(db, trip)
  add(db, id, 1, 2)
  saveAlbum(db, { name: '桜', color: 'pink', entryId: 1 })
  changeAlbumEntries(db, { albumId: id, entryIds: [1], action: 'remove' })
  assert.deepEqual(listAlbums(db, 1).map((album) => album.containsEntry), [true, false])
  deleteAlbum(db, id)
  assert.equal(db.prepare('SELECT count(*) AS n FROM entries').get().n, 3)
  assert.equal(db.prepare('SELECT count(*) AS n FROM album_entries').get().n, 1)
  db.exec('DELETE FROM entries WHERE id = 1')
  assert.equal(listAlbums(db)[0].count, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM album_entries').get().n, 0)
})
