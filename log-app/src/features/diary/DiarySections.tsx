import { type ReactNode, type Ref, useImperativeHandle, useState } from 'react'
import { JournalIcon } from '../../shared/JournalIcon'
import './diaryEditor.css'

const labels = {
  quick: 'クイックメモ',
  events: '出来事メモ',
  bullets: '箇条書きメモ',
  meals: '食事・写真',
  condition: '体調',
  habits: '習慣',
  tags: 'タグ',
  ai: 'AIアシスト',
}
type SectionId = keyof typeof labels
const order = Object.keys(labels) as SectionId[]

function toggle(ids: SectionId[], id: SectionId) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]
}

type Section = { body: ReactNode; summary?: string; hint?: string }
export type SectionControls = { reveal: (section: SectionId) => void }
type Props = {
  items: Record<SectionId, Section>
  controls: Ref<SectionControls>
}

// フォームの各項目は閉じてもマウントしたままにし、メモの選択や写真の読み込みを維持する。
export function DiarySections({ items, controls }: Props) {
  const [open, setOpen] = useState<SectionId[]>([])
  useImperativeHandle(controls, () => ({
    reveal(id) {
      setOpen((current) => current.includes(id) ? current : [...current, id])
      requestAnimationFrame(() => {
        const button = document.querySelector<HTMLButtonElement>(`#diary-section-${id} .diary-toggle`)
        button?.focus({ preventScroll: true })
        button?.scrollIntoView({ block: 'start' })
      })
    },
  }), [])

  return (
    <section className="diary-sections" aria-label="追加の記録">
      <div className="diary-sections-heading">
        <h3>もう少し記録する</h3>
      </div>
      <div className="diary-panel-list">
        {order.map((id) => {
          const { body, summary, hint } = items[id]
          const expanded = open.includes(id)
          return (
            <div key={id} className="diary-panel" id={`diary-section-${id}`}>
              <button type="button" className="diary-toggle" aria-expanded={expanded}
                aria-controls={`panel-${id}`} onClick={() => setOpen(toggle(open, id))}>
                <JournalIcon name={id} />
                {labels[id]}
                <span className={summary ? 'filled' : ''}>{summary ? '✓ ' + summary : hint}</span>
                <JournalIcon name="right" />
              </button>
              <div className="diary-panel-body" id={`panel-${id}`} hidden={!expanded}>{body}</div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
