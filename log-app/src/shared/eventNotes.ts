// 日記・履歴・AI で共有するデータ。開閉状態や画面上の ID は含めない。
export type EventNote = {
  quickMemoId?: number
  what: string
  when: string
  where: string
  who: string
  why: string
  how: string
}

export const EVENT_FIELDS = [
  { key: 'what', label: '何があった？', example: '散歩した' },
  { key: 'when', label: 'いつ？', example: '夕方' },
  { key: 'where', label: 'どこで？', example: '近所の公園で' },
  { key: 'who', label: '誰と？', example: '妹と' },
  { key: 'why', label: 'なぜ？', example: '気分転換に' },
  { key: 'how', label: 'どんなふうに？', example: 'のんびり' },
] as const

export type EventNoteDraft = {
  id: string
  note: EventNote
  expanded: boolean
}

export function createEventDraft(note?: EventNote): EventNoteDraft {
  return {
    id: crypto.randomUUID(),
    note: note ?? { what: '', when: '', where: '', who: '', why: '', how: '' },
    // クイックメモの自動時刻だけなら、復元時にも詳細は折りたたむ。
    expanded: Boolean(note && EVENT_FIELDS.slice(1).some(({ key }) =>
      note[key] && !(key === 'when' && note.quickMemoId),
    )),
  }
}

export function hasEventNote(note: EventNote) {
  return EVENT_FIELDS.some(({ key }) => note[key].trim())
}

export function collectEventNotes(drafts: EventNoteDraft[]): EventNote[] {
  return drafts.map(({ note }) => note).filter(hasEventNote)
}

// 助詞や理由は推測で補わず、書かれた言葉だけをつないで書き出しにする。
export function formatEventNote(note: EventNote) {
  const order = ['when', 'why', 'who', 'where', 'how', 'what'] as const
  let text = ''
  let separator = ''

  for (const key of order) {
    const part = note[key].trim()
    if (!part) continue

    text += separator + part
    const connects = key === 'how' || /[とでに、。，,.！？!?]$/.test(part)
    separator = connects ? '' : '、'
  }

  return text && !/[、。，,.!！?？]$/.test(text) ? text + '。' : text
}
