import { type RefObject, useState } from 'react'
import { DeleteConfirmationModal } from '../../shared/DeleteConfirmationModal'
import {
  createEventDraft,
  EVENT_FIELDS,
  formatEventNote,
  hasEventNote,
  type EventNote,
  type EventNoteDraft,
} from '../../shared/eventNotes'
import './eventNotes.css'

type EventNotesEditorProps = {
  drafts: EventNoteDraft[]
  onChange: (drafts: EventNoteDraft[]) => void
  content: string
  onContentChange: (content: string) => void
  contentRef: RefObject<HTMLTextAreaElement>
  disabled: boolean
  embedded?: boolean
}

export function EventNotesEditor({
  drafts, onChange, content, onContentChange, contentRef, disabled, embedded,
}: EventNotesEditorProps) {
  const [pendingRemoval, setPendingRemoval] = useState<EventNoteDraft | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const count = drafts.filter(({ note }) => hasEventNote(note)).length

  const update = (draft: EventNoteDraft) => {
    onChange(drafts.map((current) => current.id === draft.id ? draft : current))
  }

  const remove = (id: string) => {
    const remaining = drafts.filter((draft) => draft.id !== id)
    onChange(remaining.length ? remaining : [createEventDraft()])
    setPendingRemoval(null)
  }

  const add = () => {
    const draft = createEventDraft()
    onChange([...drafts, draft])
    requestAnimationFrame(() => document.getElementById(draft.id)?.focus())
  }

  const writeMore = (sentence: string) => {
    if (!content.includes(sentence)) {
      const separator = !content || content.endsWith('\n') ? '' : '\n'
      onContentChange(content + separator + sentence)
    }
    requestAnimationFrame(() => {
      const body = contentRef.current
      if (!body) return
      const end = body.value.lastIndexOf(sentence) + sentence.length
      body.focus()
      body.setSelectionRange(end, end)
      body.scrollIntoView({ block: 'center' })
    })
  }

  const field = (draft: EventNoteDraft, { key, label, example }: typeof EVENT_FIELDS[number]) => (
    <label className="field" key={key}>
      <span>{label}</span>
      {key === 'what' && draft.note.quickMemoId ? (
        <textarea
          id={draft.id}
          rows={Math.min(4, draft.note.what.split('\n').length)}
          placeholder={`例：${example}`}
          value={draft.note.what}
          onChange={(event) => update({
            ...draft,
            note: { ...draft.note, what: event.target.value },
          })}
        />
      ) : (
        <input
          id={key === 'what' ? draft.id : undefined}
          type="text"
          placeholder={`例：${example}`}
          value={draft.note[key]}
          onChange={(event) => update({
            ...draft,
            note: { ...draft.note, [key]: event.target.value },
          })}
          onKeyDown={(event) => {
            // 日本語変換を確定する Enter と、フォーム送信を区別する。
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault()
              if (key === 'what') update({ ...draft, expanded: true })
            }
          }}
        />
      )}
    </label>
  )

  return (
    <fieldset className={collapsed ? 'event-notes collapsed' : 'event-notes'} disabled={disabled}>
      {!embedded && <legend>
        <button
          className="event-notes-toggle"
          type="button"
          disabled={disabled}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
            <path d="m6 4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" fill="none" />
          </svg>
          出来事メモ
          <span>{collapsed && count ? `${count}件` : '5W1H・任意'}</span>
        </button>
      </legend>}
      <div hidden={collapsed}>
        <p className="event-notes-hint">ひとことだけでも保存できます。いつ、どこで、誰と過ごしたかも書き足せます。</p>
        {drafts.map((draft, index) => {
          const sentence = formatEventNote(draft.note)
          return (
            <div className="event-note" key={draft.id} role="group" aria-label={`出来事 ${index + 1}`}>
              <div className="event-note-main">
                {field(draft, EVENT_FIELDS[0])}
                <button
                  className="secondary-button"
                  type="button"
                  aria-expanded={draft.expanded}
                  aria-controls={`details-${draft.id}`}
                  onClick={() => update({ ...draft, expanded: !draft.expanded })}
                >
                  {draft.expanded ? '詳細を閉じる' : '詳しく書く'}
                  <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
                    <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" />
                  </svg>
                </button>
                {(drafts.length > 1 || sentence) && (
                  <button
                    className="secondary-button event-note-remove"
                    type="button"
                    aria-label={`出来事 ${index + 1} を削除`}
                    onClick={() => sentence ? setPendingRemoval(draft) : remove(draft.id)}
                  >
                    削除
                  </button>
                )}
              </div>
              <div className="event-note-details" id={`details-${draft.id}`} hidden={!draft.expanded}>
                {EVENT_FIELDS.slice(1).map((definition) => field(draft, definition))}
              </div>
              {sentence && (
                <div className="event-note-preview">
                  <p><strong>書き出し</strong>{sentence}</p>
                  <button className="secondary-button" type="button" onClick={() => writeMore(sentence)}>
                    {content.includes(sentence) ? '本文で続きを書く' : '本文に追記'}
                  </button>
                </div>
              )}
            </div>
          )
        })}
        {count === drafts.length && (
          <button className="secondary-button event-note-add" type="button" onClick={add}>
            ＋ 出来事を追加
          </button>
        )}
      </div>
      {pendingRemoval && (
        <DeleteConfirmationModal
          title="この出来事をメモから削除しますか？"
          description="すでに本文に追記した文章は残ります。"
          confirmLabel="削除する"
          isDeleting={false}
          onCancel={() => setPendingRemoval(null)}
          onConfirm={() => remove(pendingRemoval.id)}
        />
      )}
    </fieldset>
  )
}

export function EventNotesDetail({ notes }: { notes: EventNote[] }) {
  if (!notes.length) return null
  return (
    <section className="event-notes-detail">
      <strong className="history-detail-heading">出来事メモ</strong>
      {notes.map((note, index) => (
        <dl key={index}>
          {EVENT_FIELDS.map(({ key, label }) => note[key].trim() && (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{note[key]}</dd>
            </div>
          ))}
        </dl>
      ))}
    </section>
  )
}
