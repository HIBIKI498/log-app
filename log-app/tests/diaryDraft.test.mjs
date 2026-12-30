import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { createDraftTables, readDiaryDraft, writeDiaryDraft } from '../electron/diaryDrafts.ts'
import { habitChanges, hasDraftContent, restoreHabitChecks } from '../src/shared/diaryDraft.ts'
import { PHOTO_PREFIX } from '../src/shared/meals.ts'

const blank = {
  title: '', content: '', tags: '', selectedFixedTagIds: [],
  eventNotes: [], bulletPoints: '', meals: { breakfast: '', lunch: '', dinner: '' },
  moodScore: null, conditionScore: null, checkedHabitIds: [],
}
const date = '2026-12-19'
const otherDate = '2026-12-18'
const photo = PHOTO_PREFIX + 'AQID'
const decode = (value) => Buffer.from(value.slice(PHOTO_PREFIX.length), 'base64')

function openDatabase(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec('PRAGMA foreign_keys = ON')
  createDraftTables(db)
  return db
}

test('日付のみ、空白、箇条書きの点だけでは下書きを作らない', () => {
  assert.equal(hasDraftContent(blank, {}), false)
  assert.equal(hasDraftContent({ ...blank, title: '　', bulletPoints: '・ \n・ ' }, { lunch: null }), false)
  assert.equal(hasDraftContent({ ...blank, bulletPoints: '・ 晴れ' }, {}), true)
  assert.equal(hasDraftContent({ ...blank, moodScore: 1 }, {}), true)
  assert.equal(hasDraftContent({ ...blank, checkedHabitIds: [1] }, {}), true)
  assert.equal(hasDraftContent(blank, { lunch: photo }), true)
})

test('同じ日の2件目は既存の習慣を引き継ぎ、未変更なら下書きに数えない', () => {
  const completed = [1, 2]
  const checks = restoreHabitChecks(completed, null)
  assert.deepEqual(checks, { 1: true, 2: true })
  assert.equal(hasDraftContent({ ...blank, ...habitChanges(completed, checks) }, {}), false)
  assert.deepEqual(restoreHabitChecks(completed, { ...blank, checkedHabitIds: [3] }),
    { 1: true, 2: true, 3: true })
})

test('チェックを外した場合やアルバムを選んだ場合も入力として保存して復元する', (t) => {
  const db = openDatabase(t)
  const changes = habitChanges([1, 2], { 1: false, 2: true, 3: false })
  assert.deepEqual(changes, { checkedHabitIds: [], uncheckedHabitIds: [1] })
  assert.equal(hasDraftContent({ ...blank, ...changes }, {}), true)
  assert.equal(hasDraftContent({ ...blank, albumIds: [7] }, {}), true)
  writeDiaryDraft(db, { date, data: { ...blank, ...changes, albumIds: [1, 7] } }, decode)
  const restored = readDiaryDraft(db, date).data
  assert.deepEqual(restored.albumIds, [1, 7])
  assert.deepEqual(restoreHabitChecks([1, 2], restored), { 1: false, 2: true })
})

test('入力途中の値を日付別に復元し、日付未指定なら最後に書いた日を開く', (t) => {
  const db = openDatabase(t)
  const data = {
    ...blank, title: '昨日', content: '朝\n散歩', tags: '公園, ', selectedFixedTagIds: [3],
    eventNotes: [{ when: '朝', what: '散歩', who: '', where: '', why: '', how: '' }],
    meals: { ...blank.meals, lunch: 'おにぎり' }, moodScore: 4, conditionScore: 3, checkedHabitIds: [2],
  }
  writeDiaryDraft(db, { date, data: { ...blank, title: '今日' } }, decode)
  writeDiaryDraft(db, { date: otherDate, data, photos: { lunch: photo } }, decode)
  createDraftTables(db)
  assert.deepEqual(readDiaryDraft(db).dates, [otherDate, date])
  assert.deepEqual(readDiaryDraft(db).data, data)
  assert.deepEqual(readDiaryDraft(db).photos, { lunch: photo })
  assert.equal(readDiaryDraft(db, date).data.title, '今日')
  assert.equal(readDiaryDraft(db, '2020-01-01').data, null)
  assert.throws(() => writeDiaryDraft(db, { date: '2026-02-30', data }, decode))
  assert.throws(() => writeDiaryDraft(db, { date, data: { ...data, moodScore: 6 } }, decode))
  assert.equal(readDiaryDraft(db, date).data.title, '今日')
})

test('本文だけの更新では写真を保持し、変換に失敗した場合は写真と本文を一緒に戻す', (t) => {
  const db = openDatabase(t)
  const photos = { breakfast: photo }
  writeDiaryDraft(db, { date, data: blank, photos }, decode)
  writeDiaryDraft(db, { date, data: { ...blank, content: '追記' } }, decode)
  assert.deepEqual(readDiaryDraft(db).photos, photos)
  assert.throws(() => writeDiaryDraft(db, { date, data: blank, photos }, () => {
    throw new Error('変換失敗')
  }), /変換失敗/)
  assert.equal(readDiaryDraft(db).data.content, '追記')
  assert.deepEqual(readDiaryDraft(db).photos, photos)
  writeDiaryDraft(db, { date, data: { ...blank, content: '追記' }, photos: { breakfast: null } }, decode)
  assert.deepEqual(readDiaryDraft(db).photos, {})
})

test('破棄した日付の下書きと写真だけを削除する', (t) => {
  const db = openDatabase(t)
  for (const day of [date, otherDate]) {
    writeDiaryDraft(db, { date: day, data: blank, photos: { dinner: photo } }, decode)
  }
  writeDiaryDraft(db, { date, data: null }, decode)
  assert.deepEqual(readDiaryDraft(db).dates, [otherDate])
  assert.equal(db.prepare('SELECT count(*) AS n FROM diary_draft_photos').get().n, 1)
  assert.deepEqual(readDiaryDraft(db).photos, { dinner: photo })
})
