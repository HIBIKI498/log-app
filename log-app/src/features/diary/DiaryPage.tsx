import { type FocusEvent, type KeyboardEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  createInitialBulletPointLine,
  insertBulletPointLine,
} from '../../shared/bulletPoints'
import { getIsoWeekday, getTodayString } from '../../shared/date'
import { DeleteConfirmationModal } from '../../shared/DeleteConfirmationModal'
import type { DiaryDraftResult } from '../../shared/diaryDraft'
import { collectEventNotes, createEventDraft } from '../../shared/eventNotes'
import { DiaryQuickMemos } from '../quickMemos/DiaryQuickMemos'
import { appendMemoEvents, memoEvents, type QuickMemo } from '../../shared/quickMemos'
import { WEEKDAYS } from '../../shared/habits'
import {
  SettingsModal,
  type SettingsModalMode,
  type SettingsModalTarget,
} from '../../shared/SettingsModal'
import { SettingsShortcuts } from '../../shared/SettingsShortcuts'
import type {
  DiaryDateRequest,
  FeaturePageProps,
  FixedTagSetting,
  HabitSetting,
} from '../../shared/types'
import {
  CONDITION_OPTIONS,
  MOOD_OPTIONS,
  parseWellbeingScore,
  type WellbeingScore,
} from '../../shared/wellbeing'
import { AiDraftPreviewModal } from './AiDraftPreviewModal'
import { DiaryDraftHeader } from './DiaryDraftHeader'
import { useDiaryAutosave } from './useDiaryAutosave'
import { EventNotesEditor } from './EventNotesEditor'
import { MealEditor } from './Meals'
import type { MealPhotoDraft } from './mealPhoto'

type DiaryPageProps = FeaturePageProps & {
  onOpenAiSettings: () => void
  requestedDate: DiaryDateRequest | null
  onOpenQuickMemos: (date: string) => void
  memoDialogOpen: boolean
}

type OpenSettingsModal = {
  target: SettingsModalTarget
  mode: SettingsModalMode
}

type AiDraftPreview = {
  draft: AiDiaryDraft
  mode: 'generate' | 'rewrite'
}

type DiarySelection = {
  date?: string
  message: string
  request: DiaryDateRequest | null
}

export function DiaryPage(props: DiaryPageProps) {
  const { isActive, requestedDate } = props
  const [selection, setSelection] = useState<DiarySelection | null>(null)
  const [initial, setInitial] = useState<DiaryDraftResult | null>(null)
  const [failed, setFailed] = useState(false)

  const openDate = useCallback((date?: string, message = '') => {
    setInitial(null)
    setFailed(false)
    setSelection({ date, message, request: requestedDate })
  }, [requestedDate])

  useEffect(() => {
    if (isActive && !selection) openDate(requestedDate?.date)
  }, [isActive, selection, openDate, requestedDate])

  useEffect(() => {
    if (!selection) return
    let cancelled = false
    window.logApp.loadDiaryDraft(selection.date)
      .then((result) => {
        if (!cancelled) setInitial(result)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => { cancelled = true }
  }, [selection])

  // 復元前に空のフォームを自動保存しない。
  if (!initial || !selection) {
    return (
      <section className="log-form" hidden={!isActive}>
        {failed ? (
          <>
            <p role="alert">下書きを読み込めませんでした。</p>
            <button type="button" onClick={() => openDate(selection?.date, selection?.message)}>
              再読み込み
            </button>
          </>
        ) : <p role="status">下書きを読み込んでいます…</p>}
      </section>
    )
  }

  return <DiaryEditor {...props} initial={initial} selection={selection} openDate={openDate} />
}

type DiaryEditorProps = DiaryPageProps & {
  initial: DiaryDraftResult
  selection: DiarySelection
  openDate: (date: string, message?: string) => void
}

function DiaryEditor({
  isActive, onOpenAiSettings, requestedDate, initial, selection, openDate,
  onOpenQuickMemos, memoDialogOpen,
}: DiaryEditorProps) {
  const { date, data } = initial
  const [title, setTitle] = useState(data?.title ?? '')
  const [tags, setTags] = useState(data?.tags ?? '')
  const [content, setContent] = useState(data?.content ?? '')
  const contentRef = useRef<HTMLTextAreaElement>(null)
  const [eventDrafts, setEventDrafts] = useState(() => (
    data?.eventNotes.length ? data.eventNotes.map(createEventDraft) : [createEventDraft()]
  ))
  const [bulletPoints, setBulletPoints] = useState(data?.bulletPoints ?? '')
  const [meals, setMeals] = useState(data?.meals ?? { breakfast: '', lunch: '', dinner: '' })
  const [photoDraft, setPhotoDraft] = useState<MealPhotoDraft>({ changes: initial.photos })
  const [moodScore, setMoodScore] = useState<WellbeingScore | null>(data?.moodScore ?? null)
  const [conditionScore, setConditionScore] = useState<WellbeingScore | null>(data?.conditionScore ?? null)
  const [habitChecks, setHabitChecks] = useState<Record<number, boolean>>(() =>
    Object.fromEntries((data?.checkedHabitIds ?? []).map((id) => [id, true])),
  )
  const [isSaving, setIsSaving] = useState(false)
  const [isSwitching, setIsSwitching] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [message, setMessage] = useState('')
  const [savedMessage, setSavedMessage] = useState(selection.message)
  const [fixedTags, setFixedTags] = useState<FixedTagSetting[]>([])
  const [selectedFixedTagIds, setSelectedFixedTagIds] = useState<number[]>(data?.selectedFixedTagIds ?? [])
  const [habitSettings, setHabitSettings] = useState<HabitSetting[]>([])
  const [openSettingsModal, setOpenSettingsModal] = useState<OpenSettingsModal | null>(null)
  const [aiSettings, setAiSettings] = useState<AiSettingsSummary | null>(null)
  const [aiWorkingMode, setAiWorkingMode] = useState<'generate' | 'rewrite' | null>(null)
  const [aiMessage, setAiMessage] = useState('')
  const [aiDraftPreview, setAiDraftPreview] = useState<AiDraftPreview | null>(null)
  const isAiWorking = aiWorkingMode !== null

  const busy = isSaving || isSwitching || isAiWorking || Boolean(photoDraft.reading)
  const formRef = useRef<HTMLFormElement>(null)
  const { status, updatedAt, hasContent, flush, discard } = useDiaryAutosave(initial, {
    title, content, tags, selectedFixedTagIds, bulletPoints, meals, moodScore, conditionScore,
    eventNotes: collectEventNotes(eventDrafts),
    checkedHabitIds: Object.keys(habitChecks).map(Number).filter((id) => habitChecks[id]),
  }, photoDraft, isActive)

  useEffect(() => {
    if (!savedMessage) return
    if (status === 'pending' || message) {
      setSavedMessage('')
      return
    }
    const timeout = window.setTimeout(() => setSavedMessage(''), 5000)
    return () => window.clearTimeout(timeout)
  }, [savedMessage, status, message])

  useLayoutEffect(() => {
    if (formRef.current) formRef.current.inert = isSaving || isSwitching
  }, [isSaving, isSwitching])

  const selectedDateWeekday = getIsoWeekday(date)
  const scheduledHabitSettings = habitSettings.filter((habit) =>
    habit.weekdays.includes(selectedDateWeekday),
  )

  const loadDiarySettings = useCallback(async () => {
    try {
      const settings = await window.logApp.listSettings()
      setFixedTags(settings.fixedTags)
      setSelectedFixedTagIds((currentIds) =>
        currentIds.filter((id) => settings.fixedTags.some((tag) => tag.id === id)),
      )
      setHabitSettings(settings.habits)
      setHabitChecks((currentChecks) =>
        Object.fromEntries(
          settings.habits.map((habit) => [habit.id, currentChecks[habit.id] ?? false]),
        ),
      )
    } catch (error) {
      console.error('日記用設定の取得に失敗しました:', error)
      setMessage('設定の取得に失敗しました。SQLite の接続状態を確認してください。')
    }
  }, [])

  const loadAiSettings = useCallback(async () => {
    try {
      const settings = await window.logApp.getAiSettings()
      setAiSettings(settings)
      setAiMessage((currentMessage) => (
        settings.configured && currentMessage === '最初にOpenAI APIキーを設定してください。'
          ? 'OpenAI APIキーを設定しました。AIアシストを利用できます。'
          : currentMessage
      ))
    } catch (error) {
      console.error('AI設定の取得に失敗しました:', error)
      setAiMessage('AI設定を取得できませんでした。')
    }
  }, [])

  useEffect(() => {
    if (isActive) {
      void loadDiarySettings()
      void loadAiSettings()
    }
  }, [isActive, loadAiSettings, loadDiarySettings])

  const switchDate = useCallback(async (next: string) => {
    if (busy || !next || date === next) return
    setIsSwitching(true)
    if (await flush()) {
      openDate(next)
    } else {
      setIsSwitching(false)
    }
  }, [busy, date, flush, openDate])

  const handledRequest = useRef(selection.request)
  useEffect(() => {
    if (busy || !requestedDate || handledRequest.current === requestedDate) return
    handledRequest.current = requestedDate
    void switchDate(requestedDate.date)
  }, [busy, requestedDate, switchDate])

  const getMergedTags = () => {
    const customTags = tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
    const selectedFixedTags = fixedTags
      .filter((tag) => selectedFixedTagIds.includes(tag.id))
      .map((tag) => tag.name)

    return [...new Set([...selectedFixedTags, ...customTags])]
  }

  const handleClear = async () => {
    setIsSwitching(true)
    if (await discard()) {
      openDate(getTodayString())
    } else {
      setIsSwitching(false)
      setConfirmClear(false)
      setMessage('下書きを削除できませんでした。入力内容は残っています。')
    }
  }

  const handleBulletPointsKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) {
      return
    }

    event.preventDefault()

    const textArea = event.currentTarget
    const nextBulletPoints = insertBulletPointLine(
      textArea.value,
      textArea.selectionStart,
      textArea.selectionEnd,
    )

    setBulletPoints(nextBulletPoints.value)
    requestAnimationFrame(() => {
      textArea.setSelectionRange(nextBulletPoints.caretPosition, nextBulletPoints.caretPosition)
    })
  }

  const handleBulletPointsFocus = (event: FocusEvent<HTMLTextAreaElement>) => {
    const initialBulletPoints = createInitialBulletPointLine(bulletPoints)

    if (!initialBulletPoints) {
      return
    }

    const textArea = event.currentTarget

    setBulletPoints(initialBulletPoints.value)
    requestAnimationFrame(() => {
      textArea.setSelectionRange(
        initialBulletPoints.caretPosition,
        initialBulletPoints.caretPosition,
      )
    })
  }

  const handleAiRequest = async (mode: 'generate' | 'rewrite', memos: QuickMemo[] = []) => {
    if (!aiSettings?.configured) {
      setAiMessage('最初にOpenAI APIキーを設定してください。')
      onOpenAiSettings()
      return
    }

    if (mode === 'rewrite' && !content.trim()) {
      setAiMessage('文章を整えるには、先に日記本文を入力してください。')
      return
    }

    setAiWorkingMode(mode)
    setAiMessage('')

    try {
      const draft = await window.logApp.generateDiaryDraft({
        mode,
        date,
        title,
        tags: getMergedTags(),
        content,
        eventNotes: [...collectEventNotes(eventDrafts), ...memoEvents(memos, eventDrafts)],
        bulletPoints,
        ...meals,
        moodScore,
        conditionScore,
      })

      setAiDraftPreview({ draft, mode })
    } catch (error) {
      console.error('AIによる日記作成に失敗しました:', error)
      setAiMessage(error instanceof Error ? error.message : 'AIによる日記作成に失敗しました。')
    } finally {
      setAiWorkingMode(null)
    }
  }

  const handleSave = async () => {
    if (busy) return
    const mergedTags = getMergedTags()

    if (!date) {
      setMessage('日付を入力してください。')
      return
    }

    setIsSaving(true)
    setMessage('')

    try {
      if (!(await flush())) {
        setMessage('下書きを保存できませんでした。もう一度お試しください。')
        return
      }
      const result = await window.logApp.saveEntry({
        date,
        title,
        tags: mergedTags,
        mealPhotos: photoDraft.changes,
        content,
        eventNotes: collectEventNotes(eventDrafts),
        bulletPoints,
        ...meals,
        moodScore,
        conditionScore,
        habits: scheduledHabitSettings.map((habit) => ({
          id: habit.id,
          isDone: habitChecks[habit.id] ?? false,
        })),
      })

      openDate(
        getTodayString(),
        `${date} の日記を保存しました。ID ${result.id} · タグ ${result.tagCount}件 · 習慣 ${result.habitLogCount}件`,
      )
    } catch (error) {
      console.error('日記の保存に失敗しました:', error)
      setMessage('保存に失敗しました。SQLite の接続状態を確認してください。')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form
      ref={formRef}
      className="log-form"
      hidden={!isActive}
      onSubmit={(event) => {
        event.preventDefault()

        // 設定モーダルなど、子コンポーネントのフォーム送信では日記を保存しない。
        if (event.target !== event.currentTarget) {
          return
        }

        void handleSave()
      }}
    >
      {savedMessage && <p role="status" className="save-message">{savedMessage}</p>}
      <DiaryDraftHeader
        date={date}
        dates={initial.dates}
        status={photoDraft.reading ? 'reading' : status}
        updatedAt={updatedAt}
        onRetry={flush}
        onSwitchDate={switchDate}
        disabled={busy}
      />

      <label className="field">
        <span>タイトル</span>
        <input
          type="text"
          placeholder="無題"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>

      <DiaryQuickMemos
        date={date}
        active={isActive && !memoDialogOpen}
        drafts={eventDrafts}
        disabled={busy}
        onManage={() => onOpenQuickMemos(date)}
        onImport={(memos) => setEventDrafts((current) => appendMemoEvents(current, memos))}
        onGenerate={(memos) => void handleAiRequest('generate', memos)}
        aiMessage={aiMessage}
        generating={isAiWorking}
      />

      <EventNotesEditor
        drafts={eventDrafts}
        onChange={setEventDrafts}
        content={content}
        onContentChange={setContent}
        contentRef={contentRef}
        disabled={isSaving || isAiWorking}
      />

      <fieldset className="wellbeing-fieldset">
        <legend>今日の調子（任意）</legend>
        <div className="wellbeing-input-grid">
          <label>
            <span>気分</span>
            <select
              value={moodScore ?? ''}
              onChange={(event) => setMoodScore(parseWellbeingScore(event.target.value))}
            >
              <option value="">未設定</option>
              {MOOD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.emoji} {option.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>体調</span>
            <select
              value={conditionScore ?? ''}
              onChange={(event) => setConditionScore(parseWellbeingScore(event.target.value))}
            >
              <option value="">未設定</option>
              {CONDITION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.emoji} {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset className="meal-fieldset">
        <legend>今日の食事（任意）</legend>
        <MealEditor
          values={meals}
          onTextChange={(meal, text) => setMeals({ ...meals, [meal]: text })}
          draft={photoDraft}
          onDraftChange={setPhotoDraft}
          disabled={isSaving}
        />
      </fieldset>

      <div className="field">
        <div className="field-heading">
          <label htmlFor="diary-tags">タグ</label>
          <SettingsShortcuts
            target="タグ"
            onAdd={() => setOpenSettingsModal({ target: 'tag', mode: 'add' })}
            onManage={() => setOpenSettingsModal({ target: 'tag', mode: 'manage' })}
          />
        </div>
        {fixedTags.length > 0 ? (
          <div className="fixed-tag-selector" aria-label="固定タグを選択">
            {fixedTags.map((tag) => {
              const isSelected = selectedFixedTagIds.includes(tag.id)

              return (
                <button
                  aria-pressed={isSelected}
                  className={isSelected ? 'active' : ''}
                  key={tag.id}
                  type="button"
                  onClick={() =>
                    setSelectedFixedTagIds((currentIds) =>
                      isSelected
                        ? currentIds.filter((id) => id !== tag.id)
                        : [...currentIds, tag.id],
                    )
                  }
                >
                  {tag.name}
                </button>
              )
            })}
          </div>
        ) : null}
        <input
          id="diary-tags"
          type="text"
          placeholder="自由入力タグ（例: 仕事, 買い物）"
          value={tags}
          onChange={(event) => setTags(event.target.value)}
        />
      </div>

      <label className="field">
        <span>箇条書きメモ</span>
        <textarea
          rows={4}
          placeholder="・ 朝に散歩した"
          value={bulletPoints}
          onFocus={handleBulletPointsFocus}
          onKeyDown={handleBulletPointsKeyDown}
          onChange={(event) => setBulletPoints(event.target.value)}
        />
      </label>

      <label className="field">
        <span>出来事・日記</span>
        <textarea
          ref={contentRef}
          rows={4}
          placeholder="今日はどんな一日でしたか？"
          value={content}
          onChange={(event) => setContent(event.target.value)}
        />
      </label>

      <section className="ai-assist-panel" aria-labelledby="ai-assist-heading">
        <div className="ai-assist-header">
          <div className="ai-assist-title-row">
            <h3 id="ai-assist-heading">AIアシスト</h3>
            <span className={aiSettings?.configured ? 'configured' : ''}>
              {!aiSettings ? '設定確認中' : aiSettings.configured ? '利用可能' : '未設定'}
            </span>
          </div>
          <button
            className="secondary-button ai-assist-settings-button"
            type="button"
            disabled={isAiWorking || isSaving}
            onClick={onOpenAiSettings}
          >
            AI設定を開く
          </button>
        </div>
        <p className="ai-assist-description">
          出来事メモや箇条書きメモ、食事、タグから本文を作成したり、入力済みの文章を読みやすく整えたりできます。
        </p>
        <div className="ai-assist-actions">
          <button
            type="button"
            disabled={isAiWorking || isSaving}
            onClick={() => void handleAiRequest('generate')}
          >
            {aiWorkingMode === 'generate' ? '本文を作成中...' : 'AIで本文を作る'}
          </button>
          <button
            className="secondary-button"
            type="button"
            disabled={isAiWorking || isSaving || !content.trim()}
            onClick={() => void handleAiRequest('rewrite')}
          >
            {aiWorkingMode === 'rewrite' ? '文章を調整中...' : 'AIで文章を整える'}
          </button>
        </div>
        <p className="ai-assist-notice">
          食事の写真を除く日記の入力内容をOpenAI APIへ送信します。提案は「本文に反映」を選ぶと下書きに保存されます。
        </p>
        {aiMessage ? <p className="ai-assist-message" role="status">{aiMessage}</p> : null}
      </section>

      <section className="habit-fieldset" aria-labelledby="today-habits-heading">
        <div className="habit-fieldset-header">
          <h3 id="today-habits-heading">
            今日の習慣（{WEEKDAYS.find((weekday) => weekday.value === selectedDateWeekday)?.label ?? '-'}）
          </h3>
          <SettingsShortcuts
            target="習慣"
            onAdd={() => setOpenSettingsModal({ target: 'habit', mode: 'add' })}
            onManage={() => setOpenSettingsModal({ target: 'habit', mode: 'manage' })}
          />
        </div>
        <div className="habit-check-list">
          {scheduledHabitSettings.length > 0 ? (
            scheduledHabitSettings.map((habit) => (
              <label key={habit.id}>
                <input
                  type="checkbox"
                  checked={habitChecks[habit.id] ?? false}
                  onChange={(event) =>
                    setHabitChecks((currentChecks) => ({
                      ...currentChecks,
                      [habit.id]: event.target.checked,
                    }))
                  }
                />
                {habit.name}
              </label>
            ))
          ) : (
            <p className="empty-habit-message">この曜日に予定されている習慣はありません。</p>
          )}
        </div>
      </section>

      <div className="form-actions">
        <button type="submit" disabled={busy}>
          {isSaving ? '保存中...' : photoDraft.reading ? '写真を準備中…' : '保存する'}
        </button>
        <button
          className="secondary-button"
          type="button"
          disabled={busy}
          onClick={() => {
            if (hasContent || updatedAt || status === 'pending') setConfirmClear(true)
            else openDate(getTodayString())
          }}
        >
          クリア
        </button>
        {message && <p role="alert" className="save-message">{message}</p>}
      </div>

      {confirmClear && (
        <DeleteConfirmationModal
          title="下書きを破棄しますか？"
          description={`${date} の入力内容と下書きの写真を削除します。保存済みの日記は残ります。`}
          confirmLabel="下書きを破棄"
          isDeleting={isSwitching}
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => void handleClear()}
        />
      )}

      {openSettingsModal ? (
        <SettingsModal
          mode={openSettingsModal.mode}
          target={openSettingsModal.target}
          onClose={() => setOpenSettingsModal(null)}
          onSettingsChanged={loadDiarySettings}
        />
      ) : null}

      {aiDraftPreview ? (
        <AiDraftPreviewModal
          currentContent={content}
          currentTitle={title}
          draft={aiDraftPreview.draft}
          mode={aiDraftPreview.mode}
          onApply={() => {
            setTitle(aiDraftPreview.draft.title)
            setContent(aiDraftPreview.draft.content)
            setAiDraftPreview(null)
            setAiMessage('AIの提案を本文に反映しました。内容を確認してから保存してください。')
          }}
          onClose={() => setAiDraftPreview(null)}
        />
      ) : null}
    </form>
  )
}
