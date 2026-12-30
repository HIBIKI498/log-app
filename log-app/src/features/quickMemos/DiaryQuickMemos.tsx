import { useState } from 'react'
import { collectEventNotes, type EventNoteDraft } from '../../shared/eventNotes'
import type { QuickMemo } from '../../shared/quickMemos'
import type { useQuickMemos } from './useQuickMemos'

type DiaryQuickMemosProps = {
  query: ReturnType<typeof useQuickMemos>
  drafts: EventNoteDraft[]
  disabled: boolean
  onManage: () => void
  onImport: (memos: QuickMemo[]) => void
  onGenerate: (memos: QuickMemo[]) => void
  aiMessage: string
  generating: boolean
}

export function DiaryQuickMemos({
  query, drafts, disabled, onManage, onImport, onGenerate, aiMessage, generating,
}: DiaryQuickMemosProps) {
  const { result, error, reload } = query
  const [selected, setSelected] = useState<number[]>([])
  const [usedAi, setUsedAi] = useState(false)

  if (error) return (
    <div role="alert" className="memo-error">
      クイックメモを読み込めませんでした。
      <button type="button" className="secondary-button" onClick={reload}>再試行</button>
    </div>
  )
  if (!result) return <p role="status">読み込み中…</p>
  if (!result.memos.length) return (
    <button type="button" className="secondary-button" disabled={disabled} onClick={onManage}>
      ＋ この日のメモを追加
    </button>
  )

  const imported = new Set(collectEventNotes(drafts).map((note) => note.quickMemoId))
  const available = result.memos.filter((memo) => !imported.has(memo.id))
  const chosen = available.filter((memo) => selected.includes(memo.id))
  const allChecked = chosen.length === available.length

  return (
    <section className="diary-quick-memos" aria-label="クイックメモ">
      <div className="memo-heading">
        <h3>クイックメモ <span>{result.memos.length}件</span></h3>
        <button type="button" className="secondary-button" disabled={disabled} onClick={onManage}>
          追加・編集
        </button>
      </div>
      <div className="memo-list">
        {result.memos.map((memo) => {
          const included = imported.has(memo.id)
          return (
            <label key={memo.id}>
              <input
                type="checkbox"
                checked={included || selected.includes(memo.id)}
                disabled={disabled || included}
                onChange={(event) => setSelected(event.target.checked
                  ? [...selected, memo.id]
                  : selected.filter((id) => id !== memo.id))}
              />
              <time>{memo.time}</time>
              <span className="memo-body">{memo.text}</span>
              {included || memo.inDiary ? (
                <span className="memo-success">{included ? '取り込み済み' : '日記に保存済み'}</span>
              ) : null}
            </label>
          )
        })}
      </div>
      {available.length > 0 && (
        <>
          <div className="memo-toolbar">
            <label>
              <input
                type="checkbox"
                disabled={disabled}
                checked={allChecked}
                onChange={() => setSelected(allChecked ? [] : available.map((memo) => memo.id))}
              />
              すべて選択
            </label>
            <button
              type="button"
              disabled={disabled || !chosen.length}
              onClick={() => {
                onImport(chosen)
                setSelected([])
                setUsedAi(false)
              }}
            >
              出来事メモに取り込む
            </button>
            <button
              className="secondary-button"
              type="button"
              disabled={disabled || !chosen.length}
              onClick={() => {
                setUsedAi(true)
                onGenerate(chosen)
              }}
            >
              {usedAi && generating ? '日記を作成中…' : 'AIで日記を作成'}
            </button>
          </div>
          <p>AIで作成すると、選んだメモと日記の入力内容（写真・習慣を除く）をOpenAIに送信します。</p>
          {usedAi && aiMessage && <p role="status">{aiMessage}</p>}
        </>
      )}
    </section>
  )
}
