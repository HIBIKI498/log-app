import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { getTodayString } from '../../shared/date'
import type { QuickMemo } from '../../shared/quickMemos'
import { useQuickMemos } from './useQuickMemos'
import './quickMemos.css'

type QuickMemoDialogProps = {
  initialDate: string
  onClose: () => void
  onDiary: (date: string) => void
}

export function QuickMemoDialog({ initialDate, onClose, onDiary }: QuickMemoDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [date, setDate] = useState(initialDate)
  const [busy, setBusy] = useState(false)
  const [unsaved, setUnsaved] = useState(false)
  const canLeave = () => !busy && (!unsaved || window.confirm('入力中のクイックメモを破棄しますか？'))

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  useEffect(() => {
    if (!busy && !unsaved) return
    const preventClose = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', preventClose)
    return () => window.removeEventListener('beforeunload', preventClose)
  }, [busy, unsaved])

  return (
    <dialog
      className="quick-memo-dialog"
      aria-labelledby="quick-memo-title"
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault()
        if (canLeave()) onClose()
      }}
    >
      <div className="memo-heading">
        <h2 id="quick-memo-title">クイックメモ</h2>
        <button
          type="button"
          className="memo-close"
          aria-label="閉じる"
          disabled={busy}
          onClick={() => { if (canLeave()) onClose() }}
        >×</button>
      </div>
      <MemoDay
        key={date}
        date={date}
        busy={busy}
        setBusy={setBusy}
        setUnsaved={setUnsaved}
        onDate={(next) => {
          if (!next || next === date || !canLeave()) return
          setUnsaved(false)
          setDate(next)
        }}
        onDiary={() => { if (canLeave()) onDiary(date) }}
      />
    </dialog>
  )
}

type MemoDayProps = {
  date: string
  busy: boolean
  setBusy: (busy: boolean) => void
  setUnsaved: (unsaved: boolean) => void
  onDate: (date: string) => void
  onDiary: () => void
}

function MemoDay({ date, busy, setBusy, setUnsaved, onDate, onDiary }: MemoDayProps) {
  const { result, error, reload } = useQuickMemos(date)
  const [text, setText] = useState('')
  const [editing, setEditing] = useState<QuickMemo | null>(null)
  const [removing, setRemoving] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const savedId = useRef<number | null>(null)
  const today = getTodayString()
  const value = editing?.text ?? text
  const dates = result?.dates.filter((other) => other !== date) ?? []

  useEffect(() => {
    input.current?.focus()
  }, [editing?.id])

  useEffect(() => {
    const original = editing && result?.memos.find((memo) => memo.id === editing.id)
    const changed = editing && (original?.text !== editing.text || original?.time !== editing.time)
    setUnsaved(Boolean(text.trim() || changed))
  }, [text, editing, result, setUnsaved])

  useEffect(() => {
    if (result && savedId.current !== null) {
      document.getElementById('memo-' + savedId.current)?.scrollIntoView({ block: 'nearest' })
      savedId.current = null
    }
  }, [result])

  const save = async () => {
    if (busy || !value.trim() || (editing && !editing.time)) return
    setBusy(true)
    try {
      savedId.current = await window.logApp.saveQuickMemo({
        date, text: value, id: editing?.id, time: editing?.time,
      })
      if (editing) setEditing(null)
      else setText('')
      setRemoving(null)
      setFailed(false)
      setMessage(editing ? 'メモを更新しました' : 'メモを追加しました')
      reload()
      requestAnimationFrame(() => input.current?.focus())
    } catch {
      setFailed(true)
      setMessage('メモを保存できませんでした。もう一度お試しください。')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: number) => {
    if (busy) return
    setBusy(true)
    try {
      await window.logApp.deleteQuickMemo(id)
      setRemoving(null)
      setFailed(false)
      setMessage('メモを削除しました')
      reload()
    } catch {
      setFailed(true)
      setMessage('メモを削除できませんでした。もう一度お試しください。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="memo-date">
        <input
          aria-label="メモの日付"
          type="date"
          max="9999-12-31"
          value={date}
          disabled={busy}
          onChange={(event) => { if (event.target.validity.valid) onDate(event.target.value) }}
        />
        {date !== today && (
          <button className="secondary-button" type="button" disabled={busy} onClick={() => onDate(today)}>
            今日
          </button>
        )}
        {dates.length > 0 && (
          <select
            aria-label="メモのある日"
            value=""
            disabled={busy}
            onChange={(event) => onDate(event.target.value)}
          >
            <option value="" disabled>メモのある日</option>
            {dates.map((day) => <option key={day}>{day}</option>)}
          </select>
        )}
      </div>

      <div className="memo-compose">
        {editing && (
          <label className="memo-edit-time">
            時刻
            <input
              type="time"
              value={editing.time}
              disabled={busy}
              onChange={(event) => setEditing({ ...editing, time: event.target.value })}
            />
          </label>
        )}
        <textarea
          aria-label={editing ? 'メモを編集' : '新しいメモ'}
          placeholder="今あったことをひとこと…"
          rows={2}
          ref={input}
          value={value}
          maxLength={1000}
          disabled={busy}
          onChange={(event) => {
            if (editing) setEditing({ ...editing, text: event.target.value })
            else setText(event.target.value)
            setMessage('')
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              if (!event.repeat) void save()
            }
          }}
        />
        <div className="memo-toolbar">
          <span>{value.length >= 900 ? `${value.length} / 1,000文字` : (
            <>Enterで{editing ? '更新' : '追加'}・Shift＋Enterで改行</>
          )}</span>
          {editing && (
            <button className="secondary-button" type="button" disabled={busy} onClick={() => setEditing(null)}>
              キャンセル
            </button>
          )}
          <button
            type="button"
            className="memo-primary"
            disabled={busy || !value.trim() || Boolean(editing && !editing.time)}
            onClick={() => void save()}
          >
            {editing ? '更新' : '追加'}
          </button>
        </div>
      </div>

      <div className="memo-heading">
        <h3>{date === today ? '今日のメモ' : 'この日のメモ'} <span>{result?.memos.length ?? 0}件</span></h3>
        <span role="status" className={failed ? 'memo-error' : 'memo-success'}>{message}</span>
      </div>
      {error ? (
        <div role="alert" className="memo-error">
          メモを読み込めませんでした。<button className="secondary-button" onClick={reload}>再試行</button>
        </div>
      ) : !result?.memos.length ? (
        <p className="memo-empty">{result ? 'メモを追加すると、時刻と一緒にここに並びます。' : '読み込み中…'}</p>
      ) : (
        <ol className="memo-list">
          {result.memos.map((memo) => (
            <li key={memo.id} id={'memo-' + memo.id}>
              <time>{memo.time}</time>
              <span className="memo-body">{memo.text}</span>
              {removing === memo.id ? (
                <div className="memo-delete-check">
                  <span>このメモを削除しますか？ 取り込んだ日記には残ります。</span>
                  <button className="secondary-button" disabled={busy} onClick={() => setRemoving(null)}>
                    キャンセル
                  </button>
                  <button className="secondary-button memo-delete" disabled={busy} onClick={() => void remove(memo.id)}>
                    削除する
                  </button>
                </div>
              ) : (
                <div className="memo-row-actions">
                  <button disabled={busy || !!editing} onClick={() => {
                    setEditing(memo)
                    setRemoving(null)
                    setMessage('')
                  }}>編集</button>
                  <button className="memo-delete" disabled={busy || !!editing} onClick={() => setRemoving(memo.id)}>
                    削除
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      <div className="memo-footer">
        <span>日記で使うメモを選べます。</span>
        <button type="button" className="secondary-button" disabled={busy} onClick={onDiary}>
          この日の日記を開く →
        </button>
      </div>
    </>
  )
}
