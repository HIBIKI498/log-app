import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { createQuickMemoTable, deleteQuickMemo, listQuickMemos, saveQuickMemo } from '../electron/quickMemos.ts'
import { createDraftTables, readDiaryDraft, writeDiaryDraft } from '../electron/diaryDrafts.ts'
import { collectEventNotes, createEventDraft } from '../src/shared/eventNotes.ts'
import { appendMemoEvents, memoEvents } from '../src/shared/quickMemos.ts'

const date = '2026-12-20'
const yesterday = '2026-12-19'

function database(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(`
    CREATE TABLE entries (id INTEGER PRIMARY KEY, log_date TEXT NOT NULL);
    CREATE TABLE entry_event_notes (entry_id INTEGER PRIMARY KEY, notes TEXT NOT NULL);
  `)
  createQuickMemoTable(db)
  return db
}

test('日付ごとに時刻順、同時刻は追加順。編集は元の時刻を保ち、削除は指定した1件だけ', (t) => {
  const db = database(t)
  saveQuickMemo(db, { date: yesterday, text: '昨日' })
  const id = saveQuickMemo(db, { date, text: ' 夜ご飯 ', time: '19:00' })
  saveQuickMemo(db, { date, text: '朝', time: '07:10' })
  saveQuickMemo(db, { date, text: '散歩', time: '19:00' })
  createQuickMemoTable(db)
  const result = listQuickMemos(db, date)
  assert.deepEqual(result.dates, [date, yesterday])
  assert.deepEqual(result.memos.map((memo) => memo.text), ['朝', '夜ご飯', '散歩'])
  assert.match(listQuickMemos(db, yesterday).memos[0].time, /^\d\d:\d\d$/)
  saveQuickMemo(db, { id, date, text: '夕食' })
  assert.equal(listQuickMemos(db, date).memos[1].time, '19:00')
  saveQuickMemo(db, { id, date, text: '夕食', time: '20:30' })
  assert.equal(listQuickMemos(db, date).memos[2].text, '夕食')
  deleteQuickMemo(db, id)
  assert.deepEqual(listQuickMemos(db, date).memos.map((memo) => memo.text), ['朝', '散歩'])
  assert.equal(listQuickMemos(db, yesterday).memos.length, 1)
  assert.equal(db.prepare('SELECT count(*) AS n FROM entries').get().n, 0)
})

test('空欄、不正な日付・時刻、異なる日のIDによる更新を拒否', (t) => {
  const db = database(t)
  const id = saveQuickMemo(db, { date, text: 'メモ' })
  for (const input of [
    { text: '　\n' }, { date: '2026-02-29' }, { time: '24:00' },
    { text: 'a'.repeat(1001) }, { id, date: yesterday },
  ]) {
    assert.throws(() => saveQuickMemo(db, { date, text: 'テスト', ...input }))
  }
  assert.equal(listQuickMemos(db, date).memos[0].text, 'メモ')
})

test('既存の出来事を保持し、編集・下書き復元後も同じメモを二重に取り込まない', (t) => {
  const db = database(t)
  createDraftTables(db)
  saveQuickMemo(db, { date, text: '散歩した', time: '07:30' })
  const memos = listQuickMemos(db, date).memos
  const first = createEventDraft()
  first.note.what = '早起き'
  const drafts = appendMemoEvents([first, createEventDraft()], memos)
  assert.equal(drafts.length, 2)
  assert.equal(drafts[0].note.what, '早起き')
  assert.equal(drafts[1].note.when, '07:30')
  drafts[1].note.what = '公園を散歩した'
  writeDiaryDraft(db, { date, data: {
    title: '', content: '本文', tags: '', selectedFixedTagIds: [],
    eventNotes: collectEventNotes(drafts), bulletPoints: '',
    meals: { breakfast: '', lunch: '', dinner: '' },
    moodScore: null, conditionScore: null, checkedHabitIds: [],
  } })
  const loaded = readDiaryDraft(db, date).data.eventNotes.map(createEventDraft)
  assert.deepEqual(memoEvents(memos, loaded), [])
  assert.equal(appendMemoEvents(loaded, memos).length, 2)
  assert.equal(listQuickMemos(db, date).memos[0].text, '散歩した')
  assert.equal(loaded[1].note.what, '公園を散歩した')
})

test('日記とメモは独立し、履歴の編集後には保存済み表示が実際の出来事に従う', (t) => {
  const db = database(t)
  const id = saveQuickMemo(db, { date, text: 'ランチ' })
  const notes = memoEvents(listQuickMemos(db, date).memos, [])
  db.prepare('INSERT INTO entries VALUES (1, ?)').run(date)
  db.prepare('INSERT INTO entry_event_notes VALUES (1, ?)').run(JSON.stringify(notes))
  assert.equal(listQuickMemos(db, date).memos[0].inDiary, true)
  db.prepare('UPDATE entry_event_notes SET notes = ?').run(JSON.stringify([{ what: '昨日の話' }]))
  assert.equal(listQuickMemos(db, date).memos[0].inDiary, false)
  deleteQuickMemo(db, id)
  assert.equal(db.prepare('SELECT count(*) AS n FROM entry_event_notes').get().n, 1)
  assert.deepEqual(listQuickMemos(db, date).dates, [])
})
