import type { Meal } from './meals'

export type HomeSummary = {
  date: string
  entryCount: number
  hasDraft: boolean
  memoCount: number
  openTodos: number
  scheduled: number
  done: number
  meals: Meal[]
  drafts: Array<{ date: string; preview: string; updatedAt: string }>
  onThisDay: boolean
  memories: Array<{ date: string; preview: string }>
}
