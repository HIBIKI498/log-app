import type { EventNote } from './eventNotes'
import type { Meal, MealPhotos } from './meals'
import type { WellbeingScore } from './wellbeing'

export type DiaryDraftData = {
  title: string
  content: string
  tags: string
  selectedFixedTagIds: number[]
  eventNotes: EventNote[]
  bulletPoints: string
  meals: Record<Meal, string>
  moodScore: WellbeingScore | null
  conditionScore: WellbeingScore | null
  checkedHabitIds: number[]
  uncheckedHabitIds?: number[]
  albumIds?: number[]
}

export type DiaryDraftWrite = {
  date: string
  data: DiaryDraftData | null // null でこの日付の下書きを破棄
  photos?: MealPhotos // 変更がなければ送信しない
}

export type DiaryDraftResult = {
  date: string
  dates: string[]
  completedHabitIds?: number[]
  data: DiaryDraftData | null
  photos: MealPhotos
  updatedAt: string | null
}

// 同じ日の記録を引き継ぎ、下書きで明示的に変更した分だけ上書きする。
export function restoreHabitChecks(completed: number[], draft: DiaryDraftData | null) {
  const checks: Record<number, boolean> = {}
  for (const id of completed) checks[id] = true
  for (const id of draft?.checkedHabitIds ?? []) checks[id] = true
  for (const id of draft?.uncheckedHabitIds ?? []) checks[id] = false
  return checks
}

export function habitChanges(completed: number[], checks: Record<number, boolean>) {
  const saved = new Set(completed)
  return {
    checkedHabitIds: Object.keys(checks).map(Number).filter((id) => checks[id] && !saved.has(id)),
    uncheckedHabitIds: completed.filter((id) => checks[id] === false),
  }
}

export function hasDraftContent(data: DiaryDraftData, photos: MealPhotos) {
  return Boolean(
    data.title.trim() || data.content.trim() || data.tags.trim()
    || data.uncheckedHabitIds?.length || data.albumIds?.length
    || data.selectedFixedTagIds.length || data.eventNotes.length
    || data.bulletPoints.replace(/[・\s]/g, '')
    || Object.values(data.meals).some((text) => text.trim())
    || Object.values(photos).some(Boolean)
    || data.moodScore || data.conditionScore || data.checkedHabitIds.length,
  )
}
