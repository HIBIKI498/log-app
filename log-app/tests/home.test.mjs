import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { createDraftTables } from '../electron/diaryDrafts.ts'
import { getHomeSummary, readCompletedHabits } from '../electron/home.ts'
import { createQuickMemoTable } from '../electron/quickMemos.ts'

const today = '2026-12-30'

function database(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  createDraftTables(db)
  createQuickMemoTable(db)
  db.exec(`
    CREATE TABLE entries (
      id INTEGER PRIMARY KEY, log_date TEXT, title TEXT DEFAULT '無題',
      content TEXT, bullet_points TEXT, breakfast TEXT, lunch TEXT, dinner TEXT
    );
    CREATE TABLE entry_event_notes (entry_id INTEGER PRIMARY KEY, notes TEXT);
    CREATE TABLE entry_meal_photos (entry_id INTEGER, meal TEXT, jpeg BLOB);
    CREATE TABLE habit_schedules (habit_id INTEGER, weekday INTEGER);
    CREATE TABLE habit_logs (habit_id INTEGER, log_date TEXT, is_done INTEGER);
    CREATE TABLE todos (is_done INTEGER);
  `)
  return db
}

test('初回起動は空の集計で、不正な日付は受け付けない', (t) => {
  const db = database(t)
  assert.deepEqual(getHomeSummary(db, today), {
    date: today, entryCount: 0, openTodos: 0, scheduled: 0, done: 0,
    memoCount: 0, hasDraft: false, meals: [], drafts: [], onThisDay: false, memories: [],
  })
  assert.throws(() => getHomeSummary(db, '2026-02-30'))
})

test('写真のみの食事、複数日記の重複、曜日別の習慣、メモと未完了ToDoを集計する', (t) => {
  const db = database(t)
  db.exec(`
    INSERT INTO entries (id, log_date, breakfast, lunch) VALUES
      (1,'2026-12-30','パン',' '), (2,'2026-12-30','パン',''), (3,'2026-12-29','','うどん');
    INSERT INTO entry_meal_photos VALUES (2,'dinner',x'01');
    INSERT INTO habit_schedules VALUES (1,3), (2,3), (3,4);
    INSERT INTO habit_logs VALUES
      (1,'2026-12-30',1), (2,'2026-12-30',0), (3,'2026-12-30',1), (2,'2026-12-29',1);
    INSERT INTO quick_memos (log_date,memo_time,text) VALUES
      ('2026-12-30','12:00','メモ'), ('2026-12-29','11:00','昨日');
    INSERT INTO todos VALUES (0), (0), (1);
  `)
  const result = getHomeSummary(db, today)
  assert.equal(result.entryCount, 2)
  assert.deepEqual(result.meals, ['breakfast', 'dinner'])
  assert.equal(result.scheduled, 2)
  assert.equal(result.done, 1)
  assert.equal(result.memoCount, 1)
  assert.equal(result.openTodos, 2)
  assert.deepEqual(readCompletedHabits(db, today), [1, 3])
})

test('未来と今日を除き日付ごとに抜粋し、同じ月日があれば優先する', (t) => {
  const db = database(t)
  db.exec(`
    INSERT INTO entries (id, log_date, content) VALUES
      (1,'2026-12-29','朝'), (2,'2026-12-29','夜'), (3,'2026-12-28',''),
      (4,'2026-12-30','今日'), (5,'2026-12-31','未来');
    INSERT INTO entry_event_notes VALUES (3, '[{"what":"散歩"}]');
  `)
  assert.deepEqual(getHomeSummary(db, today).memories, [
    { date: '2026-12-29', preview: '夜' }, { date: '2026-12-28', preview: '散歩' },
  ])
  db.exec("INSERT INTO entries (log_date,title) VALUES ('2025-12-30','京都旅行')")
  const result = getHomeSummary(db, today)
  assert.equal(result.onThisDay, true)
  assert.deepEqual(result.memories, [{ date: '2025-12-30', preview: '京都旅行' }])
})

test('直近3件の下書きに今日がなくても続きを書ける', (t) => {
  const db = database(t)
  const insert = db.prepare('INSERT INTO diary_drafts VALUES (?, ?, ?)')
  for (const day of [30, 27, 28, 29]) {
    insert.run('2026-12-' + day, JSON.stringify({ content: '本文' + day }), '2026-12-30T00:00:00Z')
  }
  const result = getHomeSummary(db, today)
  assert.equal(result.hasDraft, true)
  assert.equal(result.entryCount, 0)
  assert.deepEqual(result.drafts.map((row) => row.preview), ['本文29', '本文28', '本文27'])
})
