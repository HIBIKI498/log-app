import { type ReactNode, type Ref, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { JournalIcon } from '../../shared/JournalIcon'
import './diaryEditor.css'

const labels = {
  quick: 'クイックメモ',
  events: '出来事メモ',
  bullets: '箇条書きメモ',
  meals: '食事・写真',
  condition: '体調',
  habits: '習慣',
  tags: 'タグ・アルバム',
  ai: 'AIアシスト',
}
type SectionId = keyof typeof labels
type Preferences = { order: SectionId[]; defaults: SectionId[] }
const key = 'log-app.diary.sections.v1'
const initial: Preferences = { order: Object.keys(labels) as SectionId[], defaults: [] }

function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Preferences | null
    if (saved && Array.isArray(saved.order) && Array.isArray(saved.defaults)) {
      return {
        order: [...new Set([...saved.order, ...initial.order])].filter((id) => initial.order.includes(id)),
        defaults: initial.order.filter((id) => saved.defaults.includes(id)),
      }
    }
  } catch {
    // 表示設定を読み出せない端末でも日記は書けるようにする。
  }
  return initial
}

function toggle(ids: SectionId[], id: SectionId) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]
}

function DisplaySettings({ value, onClose, onApply }: {
  value: Preferences
  onClose: () => void
  onApply: (next: Preferences) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [order, setOrder] = useState(value.order)
  const [defaults, setDefaults] = useState(value.defaults)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  const move = (index: number, direction: number) => {
    const next = order.slice()
    next.splice(index + direction, 0, ...next.splice(index, 1))
    setOrder(next)
  }

  return (
    <dialog className="diary-display" ref={ref} onCancel={onClose} aria-labelledby="display-heading">
      <h2 id="display-heading">日記の表示設定</h2>
      <p>チェックした項目は、日記を開くと最初から表示されます。矢印で順番を変更できます。</p>
      {order.map((id, index) => (
        <div key={id}>
          <label>
            <input type="checkbox" checked={defaults.includes(id)}
              onChange={() => setDefaults(toggle(defaults, id))} />
            {labels[id]}
          </label>
          <button type="button" className="secondary-button" aria-label={labels[id] + 'を上へ'}
            disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
          <button type="button" className="secondary-button" aria-label={labels[id] + 'を下へ'}
            disabled={index === order.length - 1} onClick={() => move(index, 1)}>↓</button>
        </div>
      ))}
      <footer>
        <button type="button" className="secondary-button" onClick={() => {
          setOrder(initial.order)
          setDefaults(initial.defaults)
        }}>初期設定に戻す</button>
        <button type="button" className="secondary-button" onClick={onClose}>キャンセル</button>
        <button type="button" onClick={() => onApply({ order, defaults })}>適用</button>
      </footer>
    </dialog>
  )
}

type Section = { body: ReactNode; summary?: string; hint?: string }
export type SectionControls = { reveal: (section: SectionId) => void }
type Props = {
  items: Record<SectionId, Section>
  controls: Ref<SectionControls>
}

// フォームの各項目は閉じてもマウントしたままにし、メモの選択や写真の読み込みを維持する。
export function DiarySections({ items, controls }: Props) {
  const [settings, setSettings] = useState(readPreferences)
  const [open, setOpen] = useState(settings.defaults)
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
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState(false)

  const apply = (next: Preferences) => {
    setSettings(next)
    setOpen(next.defaults)
    setEditing(false)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setError(false)
    } catch {
      setError(true)
    }
  }

  return (
    <section className="diary-sections" aria-label="追加の記録">
      <div className="diary-sections-heading">
        <h3>もう少し記録する</h3>
        <button type="button" aria-haspopup="dialog" onClick={() => setEditing(true)}>
          <JournalIcon name="options" />表示設定
        </button>
      </div>
      {error && <p role="alert">表示設定をこの端末に保存できませんでした。</p>}
      <div className="diary-panel-list">
        {settings.order.map((id) => {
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
      {editing && <DisplaySettings value={settings} onClose={() => setEditing(false)} onApply={apply} />}
    </section>
  )
}
