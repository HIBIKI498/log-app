import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  hasDraftContent, type DiaryDraftData, type DiaryDraftResult, type DiaryDraftWrite,
} from '../../shared/diaryDraft'
import type { MealPhotos } from '../../shared/meals'
import type { MealPhotoDraft } from './mealPhoto'

export type DiaryDraftStatus = 'empty' | 'restored' | 'pending' | 'saved' | 'error'

type Snapshot = {
  text: string | null
  photos: MealPhotos
}

function matches(a: Snapshot, b: Snapshot) {
  return a.text === b.text && (!a.text || a.photos === b.photos)
}

function toWrite(date: string, next: Snapshot, previous?: Snapshot): DiaryDraftWrite {
  return {
    date,
    data: next.text ? JSON.parse(next.text) : null,
    photos: next.text && next.photos !== previous?.photos ? next.photos : undefined,
  }
}

// 日付を切り替える前に flush を待ち、新しいフォームで保存状態を初期化する。
export function useDiaryAutosave(
  initial: DiaryDraftResult,
  data: DiaryDraftData,
  photoDraft: MealPhotoDraft,
  isActive: boolean,
) {
  const { date } = initial
  const { changes: photos, reading } = photoDraft
  const text = hasDraftContent(data, photos) ? JSON.stringify(data) : null
  const current = useRef({ text, photos })
  const saved = useRef(current.current)
  const writing = useRef<Promise<boolean> | null>(null)
  const discarding = useRef(false)
  const [status, setStatus] = useState<DiaryDraftStatus>(initial.updatedAt ? 'restored' : 'empty')
  const [updatedAt, setUpdatedAt] = useState(initial.updatedAt)

  // 書き込み中に入力が進んだら、最新の状態まで順に反映する。
  const flush = useCallback(() => {
    if (writing.current) return writing.current
    if (discarding.current || matches(current.current, saved.current)) return Promise.resolve(true)

    const write = async () => {
      try {
        while (!discarding.current && !matches(current.current, saved.current)) {
          const next = current.current
          const timestamp = await window.logApp.saveDiaryDraft(toWrite(date, next, saved.current))
          saved.current = next
          setUpdatedAt(timestamp)
          setStatus(timestamp ? 'saved' : 'empty')
        }
        return true
      } catch {
        setStatus('error')
        return false
      }
    }
    writing.current = write().finally(() => { writing.current = null })
    return writing.current
  }, [date])

  useLayoutEffect(() => {
    current.current = { text, photos }
    if (matches(current.current, saved.current) && !writing.current) {
      setStatus((previous) => previous === 'restored' ? previous : text ? 'saved' : 'empty')
      return
    }
    setStatus('pending')
    if (!isActive) {
      void flush()
      return
    }
    const timer = window.setTimeout(flush, 600)
    return () => window.clearTimeout(timer)
  }, [text, photos, isActive, flush])

  // 入力が途切れなくても、5秒ごとに書きかけの内容を保護する。
  useEffect(() => {
    if (status !== 'pending') return
    const timer = window.setTimeout(flush, 5000)
    return () => window.clearTimeout(timer)
  }, [status, flush])

  useLayoutEffect(() => {
    const onClose = (event: BeforeUnloadEvent) => {
      if (discarding.current) return
      if (reading) event.preventDefault()
      if (!writing.current && matches(current.current, saved.current)) return
      // 非同期保存の完了前に閉じる場合は、写真を含めた最新の状態を渡す。
      const previous = writing.current ? undefined : saved.current
      if (!window.logApp.flushDiaryDraft(toWrite(date, current.current, previous))) {
        setStatus('error')
        event.preventDefault()
      }
    }
    window.addEventListener('beforeunload', onClose)
    return () => window.removeEventListener('beforeunload', onClose)
  }, [date, reading])

  const discard = async () => {
    discarding.current = true
    await writing.current
    try {
      await window.logApp.saveDiaryDraft({ date, data: null })
      return true
    } catch {
      discarding.current = false
      if (!matches(current.current, saved.current)) setStatus('error')
      return false
    }
  }

  return { status, updatedAt, hasContent: Boolean(text), flush, discard }
}
