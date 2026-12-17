import { useEffect, useRef, useState } from 'react'
import { MEAL_KEYS, MEAL_LABELS as labels, type Meal, type MealPhotos } from '../../shared/meals'
import { appendFood, includesFood } from '../../shared/foodFrequency'
import { useFrequentFoods } from '../../shared/useFrequentFoods'
import { ACCEPTED_PHOTOS, prepareMealPhoto, type MealPhotoDraft } from './mealPhoto'
import './meals.css'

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

type FoodPickerProps = {
  meal: Meal
  text: string
  onChange: (text: string) => void
  disabled: boolean
}

function FoodPicker({ meal, text, onChange, disabled }: FoodPickerProps) {
  const [open, setOpen] = useState(false)
  const { foods, error } = useFrequentFoods(meal, 0, open)
  const toggle = useRef<HTMLButtonElement>(null)

  return (
    <div
      className="food-picker"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpen(false)
          toggle.current?.focus()
        }
      }}
    >
      <button
        type="button"
        className="food-picker-toggle"
        aria-expanded={open}
        aria-label={`${labels[meal]}のよく食べるもの`}
        ref={toggle}
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        よく食べるもの
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16">
          <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      </button>
      {open && (
        <div className="food-picker-options">
          <span role="status">
            {error || (!foods ? '集計中…' : foods.length
              ? '全期間の上位5品から追加'
              : `${labels[meal]}の記録がまだありません。`)}
          </span>
          {foods?.slice(0, 5).map(({ name, count }) => {
            const selected = includesFood(text, name)
            return (
              <button
                key={name}
                type="button"
                aria-disabled={selected || disabled}
                onClick={() => {
                  if (!selected && !disabled) onChange(appendFood(text, name))
                }}
              >
                <span>{selected && '✓ '}{name}</span>
                <small>{count.toLocaleString()}回</small>
              </button>
            )
          })}
        </div>
      )}
    </div>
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
              <div className="meal-field-heading">
                <span>{label}</span>
                <FoodPicker
                  meal={meal}
                  text={values[meal]}
                  onChange={(text) => onTextChange(meal, text)}
                  disabled={disabled}
                />
              </div>
              <textarea
                aria-label={label}
                rows={2}
                placeholder={`例: ${examples[meal]}`}
                value={values[meal]}
                disabled={disabled}
                onChange={(event) => onTextChange(meal, event.target.value)}
              />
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
