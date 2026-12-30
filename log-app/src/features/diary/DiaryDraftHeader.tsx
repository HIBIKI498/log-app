import { getTodayString } from '../../shared/date'
import type { DiaryDraftStatus } from './useDiaryAutosave'
import './diaryDraft.css'

type DiaryDraftHeaderProps = {
  date: string
  dates: string[]
  status: DiaryDraftStatus | 'reading'
  updatedAt: string | null
  onRetry: () => void
  onSwitchDate: (date: string) => void
  disabled: boolean
}

export function DiaryDraftHeader({
  date, dates, status, updatedAt, onRetry, onSwitchDate, disabled,
}: DiaryDraftHeaderProps) {
  const today = getTodayString()
  const otherDates = dates.filter((day) => day !== date)
  const time = updatedAt && new Date(updatedAt).toLocaleTimeString('ja-JP', {
    hour: '2-digit', minute: '2-digit',
  })
  const label = status === 'reading' ? '写真を準備中…'
    : status === 'pending' ? '下書きを保存中…'
    : status === 'restored' ? '下書きを復元しました'
    : status === 'saved' ? `下書き保存済み · ${time}`
    : '下書きは自動で保存されます'

  return (
    <div className="diary-top">
      <div className="diary-draft-heading">
        <h2>{date === today ? '今日の日記' : '日記'}</h2>
        {status === 'error' ? (
          <div className="diary-draft-error" role="alert">
            下書きを保存できませんでした
            <button type="button" className="secondary-button" onClick={onRetry}>再試行</button>
          </div>
        ) : (
          <span className="diary-draft-status" role="status">
            {status === 'saved' || status === 'restored' ? (
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
                <path d="m2.5 8 3.5 3.5 7.5-8" stroke="currentColor" strokeWidth="1.7" fill="none" />
              </svg>
            ) : null}
            {label}
          </span>
        )}
      </div>
      <div className="diary-draft-dates">
        <label className="field">
          <input
            aria-label="日付"
            type="date"
            max="9999-12-31"
            value={date}
            disabled={disabled}
            onChange={(event) => {
              if (event.target.validity.valid) onSwitchDate(event.target.value)
            }}
          />
        </label>
        {date !== today && (
          <button
            type="button"
            className="secondary-button"
            disabled={disabled}
            onClick={() => onSwitchDate(today)}
          >
            今日へ
          </button>
        )}
        {otherDates.length > 0 && (
          <label className="field">
            <select aria-label="ほかの下書き" value="" disabled={disabled} onChange={(event) => onSwitchDate(event.target.value)}>
              <option value="" disabled>ほかの下書き（{otherDates.length}）</option>
              {otherDates.map((day) => <option key={day} value={day}>{day}</option>)}
            </select>
          </label>
        )}
      </div>
    </div>
  )
}
