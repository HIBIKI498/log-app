import { useEffect, useRef, useState } from 'react'
import { MEAL_KEYS, type Meal, type MealPhotos } from '../../shared/meals'
import { ACCEPTED_PHOTOS, prepareMealPhoto, type MealPhotoDraft } from './mealPhoto'
import './meals.css'

const labels = { breakfast: '朝食', lunch: '昼食', dinner: '夕食' }
const examples = { breakfast: 'トースト、ヨーグルト', lunch: 'おにぎり、みそ汁', dinner: 'カレー、サラダ' }

function useSavedPhotos(entryId?: number) {
  const [photos, setPhotos] = useState<MealPhotos>({})
  const [loading, setLoading] = useState(Boolean(entryId))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!entryId) return
    let active = true
    setLoading(true)
    setError('')
    window.logApp.getMealPhotos(entryId)
      .then((result) => {
        if (active) setPhotos(result)
      })
      .catch(() => {
        if (active) setError('保存した写真を読み込めませんでした。もう一度開いてください。')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [entryId])

  return { photos, loading, error }
}

function PhotoPreview({ src, label }: { src: string; label: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button
        type="button"
        className="meal-photo-preview"
        aria-label={`${label}の写真を拡大`}
        onClick={() => dialog.current?.showModal()}
      >
        <img src={src} alt={`${label}の写真`} />
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10" cy="10" r="6" />
          <path d="m15 15 6 6M10 7v6M7 10h6" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        className="meal-photo-dialog"
        aria-label={`${label}の写真`}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close()
        }}
      >
        <div>
          <strong>{label}の写真</strong>
          <button type="button" className="secondary-button" onClick={() => dialog.current?.close()}>
            閉じる
          </button>
        </div>
        <img src={src} alt={`${label}の写真`} />
      </dialog>
    </>
  )
}

type MealEditorProps = {
  values: Record<Meal, string>
  onTextChange: (meal: Meal, text: string) => void
  draft: MealPhotoDraft
  onDraftChange: (draft: MealPhotoDraft) => void
  savedEntryId?: number
  disabled: boolean
}

export function MealEditor({
  values, onTextChange, draft, onDraftChange, savedEntryId, disabled,
}: MealEditorProps) {
  const { photos, loading, error } = useSavedPhotos(savedEntryId)
  const busy = disabled || loading || Boolean(error || draft.reading)
  const gridRef = useRef<HTMLDivElement>(null)
  const inputs = useRef<Partial<Record<Meal, HTMLInputElement | null>>>({})

  const choosePhoto = async (meal: Meal, file: File) => {
    if (busy) return
    onDraftChange({ changes: draft.changes, reading: meal })
    try {
      const photo = await prepareMealPhoto(file)
      if (gridRef.current) onDraftChange({ changes: { ...draft.changes, [meal]: photo } })
    } catch (reason) {
      if (!gridRef.current) return
      const message = reason instanceof Error ? reason.message : '写真を追加できませんでした。'
      onDraftChange({ changes: draft.changes, error: { meal, message } })
    }
  }

  return (
    <>
      <div className="meal-input-grid" ref={gridRef}>
        {MEAL_KEYS.map((meal) => {
          const label = labels[meal]
          const photo = draft.changes[meal] === undefined ? photos[meal] : draft.changes[meal]
          return (
            <div
              key={meal}
              className="meal-input"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                const file = event.dataTransfer.files[0]
                if (file) void choosePhoto(meal, file)
              }}
              onPaste={(event) => {
                const file = event.clipboardData.files[0]
                if (file) {
                  event.preventDefault()
                  void choosePhoto(meal, file)
                }
              }}
            >
              <label>
                <span>{label}</span>
                <textarea
                  rows={2}
                  placeholder={`例: ${examples[meal]}`}
                  value={values[meal]}
                  disabled={disabled}
                  onChange={(event) => onTextChange(meal, event.target.value)}
                />
              </label>
              {photo && <PhotoPreview src={photo} label={label} />}
              <div className="meal-photo-actions">
                <input
                  type="file"
                  ref={(node) => { inputs.current[meal] = node }}
                  accept={ACCEPTED_PHOTOS.join(',')}
                  aria-label={`${label}の写真`}
                  disabled={busy}
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    if (file) void choosePhoto(meal, file)
                  }}
                />
                <button
                  type="button"
                  className="secondary-button"
                  aria-label={`${label}の写真を${photo ? '変更' : '追加'}`}
                  disabled={busy}
                  onClick={() => inputs.current[meal]?.click()}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <circle cx="8" cy="9" r="1.5" />
                    <path d="m3 17 5-5 4 4 4-5 5 5" />
                  </svg>
                  {draft.reading === meal ? '読込中…' : photo ? '写真を変更' : '写真を追加'}
                </button>
                {photo && (
                  <button
                    type="button"
                    className="secondary-button meal-photo-remove"
                    aria-label={`${label}の写真を外す`}
                    disabled={busy}
                    onClick={() => onDraftChange({ changes: { ...draft.changes, [meal]: null } })}
                  >
                    外す
                  </button>
                )}
              </div>
              {draft.error?.meal === meal && <p className="meal-photo-error" role="alert">{draft.error.message}</p>}
            </div>
          )
        })}
      </div>
      {error && <p className="meal-photo-error" role="alert">{error}</p>}
      <p className="meal-photo-hint">
        {loading ? '写真を読み込み中…' : '各食1枚まで。JPEG・PNG・WebP（20MB以下）を選択、ドロップ、または貼り付けできます。'}
      </p>
    </>
  )
}

export function MealDetails({ entry }: { entry: EntryHistoryItem }) {
  const { photos, loading, error } = useSavedPhotos(entry.hasMealPhotos ? entry.id : undefined)
  return (
    <div className={entry.hasMealPhotos ? 'history-meal-detail with-photos' : 'history-meal-detail'}>
      <strong className="history-detail-heading">食事</strong>
      {loading && <p role="status">写真を読み込み中…</p>}
      {error && <p className="meal-photo-error" role="alert">{error}</p>}
      <dl>
        {MEAL_KEYS.map((meal) => {
          const src = photos[meal]
          if (!entry[meal] && !src) return null
          return (
            <div key={meal}>
              <dt>{labels[meal]}</dt>
              <dd>
                {entry[meal]}
                {src && <PhotoPreview src={src} label={labels[meal]} />}
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
