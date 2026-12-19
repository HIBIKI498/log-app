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
}

export type DiaryDraftWrite = {
  date: string
  data: DiaryDraftData | null // null でこの日付の下書きを破棄
  photos?: MealPhotos // 変更がなければ送信しない
}

export type DiaryDraftResult = {
  date: string
  dates: string[]
  data: DiaryDraftData | null
  photos: MealPhotos
  updatedAt: string | null
}

export function hasDraftContent(data: DiaryDraftData, photos: MealPhotos) {
  return Boolean(
    data.title.trim() || data.content.trim() || data.tags.trim()
    || data.selectedFixedTagIds.length || data.eventNotes.length
    || data.bulletPoints.replace(/[・\s]/g, '')
    || Object.values(data.meals).some((text) => text.trim())
    || Object.values(photos).some(Boolean)
    || data.moodScore || data.conditionScore || data.checkedHabitIds.length,
  )
}
