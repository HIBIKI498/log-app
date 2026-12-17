import assert from 'node:assert/strict'
import test from 'node:test'
import { appendFood, rankFoods } from '../src/shared/foodFrequency.ts'

const record = (date, breakfast, lunch = '', dinner = '') => ({ date, breakfast, lunch, dinner })

test('同じ日・同じ食事の重複を除き、別の食事では数える', () => {
  const records = [
    record('2026-12-16', 'みそ汁、みそ汁', '', 'みそ汁'),
    record('2026-12-16', 'みそ汁'),
    record('2026-12-17', 'みそ汁'),
  ]
  assert.deepEqual(rankFoods(records, 'all'), [
    { name: 'みそ汁', count: 3, lastDate: '2026-12-17' },
  ])
  assert.equal(rankFoods(records, 'breakfast')[0].count, 2)
  assert.deepEqual(rankFoods(records, 'lunch'), [])
  assert.equal(rankFoods(records, 'dinner')[0].lastDate, '2026-12-16')
})

test('料理名の区切り・全角半角・大文字小文字を認識し、分量や料理名中の空白は残す', () => {
  const result = rankFoods([
    record('2026-12-16', '・ ﾊﾟﾝ, ＣＯＦＦＥＥ，りんご 1/2\r\n・ 野菜 サラダ'),
    record('2026-12-17', 'パン、coffee'),
  ], 'all')
  assert.deepEqual(Object.fromEntries(result.map((item) => [item.name, item.count])), {
    パン: 2, coffee: 2, 'りんご 1/2': 1, '野菜 サラダ': 1,
  })
})

test('未記録や欠食を除外し、同じ回数なら最後の記録日の新しい順に並べる', () => {
  assert.deepEqual(rankFoods([], 'all'), [])
  const result = rankFoods([
    record('2026-12-15', '朝食抜き', 'なし', '焼き魚'),
    record('2026-12-16', '納豆', '　', '無し'),
    record('2026-12-17', '・ ', '---', '未設定'),
  ], 'all')
  assert.deepEqual(result.map(({ name }) => name), ['納豆', '焼き魚'])
})

test('候補の追記は入力済みの文字と区切りを保持し、同じ料理を重ねない', () => {
  assert.equal(appendFood('', 'ご飯'), 'ご飯')
  assert.equal(appendFood('納豆', 'ご飯'), '納豆、ご飯')
  assert.equal(appendFood('納豆\n', 'ご飯'), '納豆\nご飯')
  assert.equal(appendFood('ﾊﾟﾝ、コーヒー', 'パン'), 'ﾊﾟﾝ、コーヒー')
  assert.equal(appendFood('焼きそば', 'そば'), '焼きそば、そば')
})
