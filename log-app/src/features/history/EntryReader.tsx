import { type ReactNode, useId } from 'react'
import { formatEventNote } from '../../shared/eventNotes'
import { CONDITION_OPTIONS, formatWellbeingScore, MOOD_OPTIONS } from '../../shared/wellbeing'
import { EventNotesDetail } from '../diary/EventNotesEditor'
import { MealDetails } from '../diary/Meals'

function splitBulletPoints(bulletPoints: string) {
  return bulletPoints
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-・*]\s*/, '').trim())
    .filter(Boolean)
}

type EntryReaderProps = {
  entry: EntryHistoryItem
  isDetailOpen: boolean
  onToggle: () => void
  onTagClick?: (tag: string) => void
  disabled?: boolean
  children?: ReactNode
}

// 履歴とアルバムで同じ日記を表示する。写真の読み込みは詳細を開くまで待つ。
export function EntryReader({
  entry, isDetailOpen, onToggle, onTagClick, disabled, children,
}: EntryReaderProps) {
  const detailPanelId = useId()
  const bulletPointItems = splitBulletPoints(entry.bulletPoints)
  const hasMealRecord = Boolean(entry.breakfast || entry.lunch || entry.dinner || entry.hasMealPhotos)

  return (
    <>
      <div className="history-item-header">
        <div>
          <time dateTime={entry.date}>{entry.date}</time>
          <h3>{entry.title || '無題'}</h3>
        </div>
        {entry.hasMealPhotos && <span className="meal-photo-badge">食事の写真あり</span>}
      </div>
      {entry.tags.length > 0 ? (
        <div className="history-tags">
          {entry.tags.map((tag) => onTagClick ? (
            <button
              key={`${entry.id}-${tag}`}
              type="button"
              onClick={() => onTagClick(tag)}
            >
              {tag}
            </button>
          ) : <span key={tag}>{tag}</span>)}
        </div>
      ) : null}
      {entry.moodScore !== null || entry.conditionScore !== null ? (
        <div className="history-wellbeing-summary" aria-label="その日の調子">
          {entry.moodScore !== null ? (
            <span>
              <strong>気分</strong>
              {formatWellbeingScore(entry.moodScore, MOOD_OPTIONS)}
            </span>
          ) : null}
          {entry.conditionScore !== null ? (
            <span>
              <strong>体調</strong>
              {formatWellbeingScore(entry.conditionScore, CONDITION_OPTIONS)}
            </span>
          ) : null}
        </div>
      ) : null}
      <p className="history-item-content">
        {entry.content || entry.eventNotes.map(formatEventNote).join('\n') ||
          (entry.hasMealPhotos ? '「詳細」で食事の写真を見られます。' : '日記本文はありません。')}
      </p>
      {isDetailOpen ? (
        <div className="history-detail-panel" id={detailPanelId}>
          <EventNotesDetail notes={entry.eventNotes} />
          <strong className="history-detail-heading">箇条書きメモ</strong>
          {bulletPointItems.length > 0 ? (
            <ul className="history-bullet-list">
              {bulletPointItems.map((item, index) => (
                <li key={`${entry.id}-${index}-${item}`}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="history-detail-empty">箇条書きメモはありません。</p>
          )}
          {hasMealRecord && <MealDetails entry={entry} />}
        </div>
      ) : null}
      <div className="history-actions">
        <button
          aria-controls={detailPanelId}
          aria-expanded={isDetailOpen}
          className="secondary-button"
          type="button"
          disabled={disabled}
          onClick={onToggle}
        >
          {isDetailOpen ? '詳細を閉じる' : '詳細'}
        </button>
        {children}
      </div>
    </>
  )
}
