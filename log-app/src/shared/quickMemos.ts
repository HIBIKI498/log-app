import { createEventDraft, hasEventNote, type EventNote, type EventNoteDraft } from './eventNotes.ts'

export type QuickMemo = {
  id: number
  time: string
  text: string
  inDiary: boolean
}

export type QuickMemoInput = {
  id?: number
  date: string
  time?: string
  text: string
}

export type QuickMemoList = {
  dates: string[]
  memos: QuickMemo[]
}

// 取り込み後に本文や時刻を書き直しても、同じメモを二重に追加しない。
export function memoEvents(memos: QuickMemo[], drafts: EventNoteDraft[]): EventNote[] {
  const existing = new Set(drafts.filter(({ note }) => hasEventNote(note)).map(({ note }) => note.quickMemoId))
  return memos
    .filter((memo) => !existing.has(memo.id))
    .map(({ id, text, time }) => ({
      quickMemoId: id, what: text, when: time, where: '', who: '', why: '', how: '',
    }))
}

export function appendMemoEvents(drafts: EventNoteDraft[], memos: QuickMemo[]) {
  const events = memoEvents(memos, drafts)
  if (!events.length) return drafts
  const existing = drafts.filter(({ note }) => hasEventNote(note))
  return [...existing, ...events.map(createEventDraft)]
}
