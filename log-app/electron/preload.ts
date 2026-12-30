import { ipcRenderer, contextBridge } from 'electron'
import type { AlbumChange, AlbumInput, DiaryAlbum } from '../src/shared/albums'
import type { DiaryDraftResult, DiaryDraftWrite } from '../src/shared/diaryDraft'
import type { QuickMemoInput, QuickMemoList } from '../src/shared/quickMemos'
import type { EventNote } from '../src/shared/eventNotes'
import type { FoodFilter, FoodPeriod, FrequentFood } from '../src/shared/foodFrequency'

type WellbeingScore = 1 | 2 | 3 | 4 | 5

type AiSettingsInput = {
  apiKey: string
  model: string
}

type AiSettingsSummary = {
  configured: boolean
  model: string
  modelOptions: Array<{
    id: string
    label: string
  }>
}

type AiDiaryInput = {
  mode: 'generate' | 'rewrite'
  date: string
  title: string
  tags: string[]
  content: string
  bulletPoints: string
  eventNotes: EventNote[]
  breakfast: string
  lunch: string
  dinner: string
  moodScore: WellbeingScore | null
  conditionScore: WellbeingScore | null
}

type AiDiaryDraft = {
  title: string
  content: string
}

type SaveEntryInput = {
  albumIds?: number[]
  mealPhotos?: DiaryMealPhotos
  date: string
  title: string
  tags: string[]
  content: string
  bulletPoints: string
  eventNotes: EventNote[]
  breakfast: string
  lunch: string
  dinner: string
  moodScore: WellbeingScore | null
  conditionScore: WellbeingScore | null
  habits: Array<{
    id: number
    isDone: boolean
  }>
}

type EntryHistoryItem = {
  hasMealPhotos: boolean
  id: number
  date: string
  title: string
  content: string
  bulletPoints: string
  eventNotes: EventNote[]
  breakfast: string
  lunch: string
  dinner: string
  moodScore: WellbeingScore | null
  conditionScore: WellbeingScore | null
  tags: string[]
}

type EntrySearchFilters = {
  albumId?: number
  keyword?: string
  tag?: string
  startDate?: string
  endDate?: string
  resultLimit?: number | null
}

type UpdateEntryInput = {
  mealPhotos?: DiaryMealPhotos
  id: number
  date: string
  title: string
  tags: string[]
  content: string
  bulletPoints: string
  eventNotes: EventNote[]
  breakfast: string
  lunch: string
  dinner: string
  moodScore: WellbeingScore | null
  conditionScore: WellbeingScore | null
}

type HabitAchievementReportItem = {
  id: number
  name: string
  doneCount: number
  totalCount: number
  achievementRate: number
}

type SettingsItem = {
  id: number
  name: string
}

type HabitSettingItem = SettingsItem & {
  weekdays: number[]
}

type SettingsData = {
  fixedTags: Array<SettingsItem & { isFixed: boolean }>
  habits: HabitSettingItem[]
}

type TodoPriority = 'low' | 'normal' | 'high'

type TodoInput = {
  title: string
  dueDate: string
  priority: TodoPriority
}

type TodoItem = Omit<TodoInput, 'dueDate'> & {
  id: number
  dueDate: string | null
  isDone: boolean
  createdAt: string
}

contextBridge.exposeInMainWorld('logApp', {
  getHomeSummary(date: string) {
    return ipcRenderer.invoke('home:summary', date) as Promise<import('../src/shared/home').HomeSummary>
  },
  listAlbums(entryId?: number) {
    return ipcRenderer.invoke('albums:list', entryId) as Promise<DiaryAlbum[]>
  },
  saveAlbum(input: AlbumInput) {
    return ipcRenderer.invoke('albums:save', input) as Promise<number | null>
  },
  changeAlbumEntries(input: AlbumChange) {
    return ipcRenderer.invoke('albums:change-entries', input) as Promise<number>
  },
  deleteAlbum(id: number) {
    return ipcRenderer.invoke('albums:delete', id) as Promise<void>
  },
  listQuickMemos(date: string) {
    return ipcRenderer.invoke('quick-memos:list', date) as Promise<QuickMemoList>
  },
  saveQuickMemo(input: QuickMemoInput) {
    return ipcRenderer.invoke('quick-memos:save', input) as Promise<number>
  },
  deleteQuickMemo(id: number) {
    return ipcRenderer.invoke('quick-memos:delete', id) as Promise<void>
  },
  loadDiaryDraft(date?: string) {
    return ipcRenderer.invoke('drafts:load', date) as Promise<DiaryDraftResult>
  },
  saveDiaryDraft(input: DiaryDraftWrite) {
    return ipcRenderer.invoke('drafts:save', input) as Promise<string | null>
  },
  flushDiaryDraft(input: DiaryDraftWrite) {
    return ipcRenderer.sendSync('drafts:flush', input) as boolean
  },
  deleteAiSettings() {
    return ipcRenderer.invoke('ai:delete-settings') as Promise<AiSettingsSummary>
  },
  generateDiaryDraft(input: AiDiaryInput) {
    return ipcRenderer.invoke('ai:generate-diary', input) as Promise<AiDiaryDraft>
  },
  getAiSettings() {
    return ipcRenderer.invoke('ai:get-settings') as Promise<AiSettingsSummary>
  },
  saveAiSettings(input: AiSettingsInput) {
    return ipcRenderer.invoke('ai:save-settings', input) as Promise<AiSettingsSummary>
  },
  testOpenAiConnection(input: AiSettingsInput) {
    return ipcRenderer.invoke('ai:test-connection', input) as Promise<{ ok: true }>
  },
  addTodo(todo: TodoInput) {
    return ipcRenderer.invoke('todos:add', todo) as Promise<{ id: number }>
  },
  addFixedTag(name: string) {
    return ipcRenderer.invoke('settings:add-fixed-tag', name) as Promise<{ id: number }>
  },
  addHabit(name: string, weekdays: number[]) {
    return ipcRenderer.invoke('settings:add-habit', name, weekdays) as Promise<{ id: number }>
  },
  deleteFixedTag(id: number) {
    return ipcRenderer.invoke('settings:delete-fixed-tag', id) as Promise<{ id: number }>
  },
  deleteHabit(id: number) {
    return ipcRenderer.invoke('settings:delete-habit', id) as Promise<{ id: number }>
  },
  deleteTodo(id: number) {
    return ipcRenderer.invoke('todos:delete', id) as Promise<{ id: number }>
  },
  deleteEntry(id: number) {
    return ipcRenderer.invoke('entries:delete', id) as Promise<{ id: number }>
  },
  getMealPhotos(entryId: number) {
    return ipcRenderer.invoke('entries:meal-photos', entryId) as Promise<DiaryMealPhotos>
  },
  listEntries(filters: EntrySearchFilters = {}) {
    return ipcRenderer.invoke('entries:list', filters) as Promise<EntryHistoryItem[]>
  },
  listEntryTags() {
    return ipcRenderer.invoke('entries:list-tags') as Promise<string[]>
  },
  listFrequentFoods(filter: FoodFilter, days: FoodPeriod) {
    return ipcRenderer.invoke('reports:frequent-foods', filter, days) as Promise<FrequentFood[]>
  },
  listHabitAchievementReports() {
    return ipcRenderer.invoke(
      'reports:habit-achievements',
    ) as Promise<HabitAchievementReportItem[]>
  },
  listSettings() {
    return ipcRenderer.invoke('settings:list') as Promise<SettingsData>
  },
  listTodos() {
    return ipcRenderer.invoke('todos:list') as Promise<TodoItem[]>
  },
  saveEntry(entry: SaveEntryInput) {
    return ipcRenderer.invoke('entries:save', entry)
  },
  updateFixedTag(id: number, name: string) {
    return ipcRenderer.invoke('settings:update-fixed-tag', id, name) as Promise<{ id: number }>
  },
  updateHabit(id: number, name: string, weekdays: number[]) {
    return ipcRenderer.invoke('settings:update-habit', id, name, weekdays) as Promise<{
      id: number
    }>
  },
  updateTodoStatus(id: number, isDone: boolean) {
    return ipcRenderer.invoke('todos:update-status', id, isDone) as Promise<{ id: number }>
  },
  updateTodo(id: number, todo: TodoInput) {
    return ipcRenderer.invoke('todos:update', id, todo) as Promise<{ id: number }>
  },
  updateEntry(entry: UpdateEntryInput) {
    return ipcRenderer.invoke('entries:update', entry) as Promise<{
      id: number
      tagCount: number
    }>
  },
})
