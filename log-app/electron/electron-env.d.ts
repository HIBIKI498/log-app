/// <reference types="vite-plugin-electron/electron-env" />

declare namespace NodeJS {
  interface ProcessEnv {
    APP_ROOT: string
    VITE_PUBLIC: string
    SQLITE_DB_PATH?: string
  }
}

type WellbeingScore = 1 | 2 | 3 | 4 | 5
type DiaryEventNote = import('../src/shared/eventNotes').EventNote
type DiaryMealPhotos = import('../src/shared/meals').MealPhotos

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
  eventNotes: DiaryEventNote[]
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
  eventNotes: DiaryEventNote[]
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

type SaveEntryResult = {
  id: number
  tagCount: number
  habitLogCount: number
}

type EntryHistoryItem = {
  hasMealPhotos: boolean
  id: number
  date: string
  title: string
  content: string
  bulletPoints: string
  eventNotes: DiaryEventNote[]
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
  eventNotes: DiaryEventNote[]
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

interface Window {
  logApp: {
    getHomeSummary(date: string): Promise<import('../src/shared/home').HomeSummary>
    listAlbums(entryId?: number): Promise<import('../src/shared/albums').DiaryAlbum[]>
    saveAlbum(input: import('../src/shared/albums').AlbumInput): Promise<number | null>
    changeAlbumEntries(input: import('../src/shared/albums').AlbumChange): Promise<number>
    deleteAlbum(id: number): Promise<void>
    listQuickMemos(date: string): Promise<import('../src/shared/quickMemos').QuickMemoList>
    saveQuickMemo(input: import('../src/shared/quickMemos').QuickMemoInput): Promise<number>
    deleteQuickMemo(id: number): Promise<void>
    loadDiaryDraft(date?: string): Promise<import('../src/shared/diaryDraft').DiaryDraftResult>
    saveDiaryDraft(input: import('../src/shared/diaryDraft').DiaryDraftWrite): Promise<string | null>
    flushDiaryDraft(input: import('../src/shared/diaryDraft').DiaryDraftWrite): boolean
    deleteAiSettings(): Promise<AiSettingsSummary>
    generateDiaryDraft(input: AiDiaryInput): Promise<AiDiaryDraft>
    getAiSettings(): Promise<AiSettingsSummary>
    saveAiSettings(input: AiSettingsInput): Promise<AiSettingsSummary>
    testOpenAiConnection(input: AiSettingsInput): Promise<{ ok: true }>
    addTodo(todo: TodoInput): Promise<{ id: number }>
    addFixedTag(name: string): Promise<{ id: number }>
    addHabit(name: string, weekdays: number[]): Promise<{ id: number }>
    deleteFixedTag(id: number): Promise<{ id: number }>
    deleteHabit(id: number): Promise<{ id: number }>
    deleteTodo(id: number): Promise<{ id: number }>
    deleteEntry(id: number): Promise<{ id: number }>
    getMealPhotos(entryId: number): Promise<DiaryMealPhotos>
    listEntries(filters?: EntrySearchFilters): Promise<EntryHistoryItem[]>
    listEntryTags(): Promise<string[]>
    listFrequentFoods(
      filter: import('../src/shared/foodFrequency').FoodFilter,
      days: import('../src/shared/foodFrequency').FoodPeriod,
    ): Promise<import('../src/shared/foodFrequency').FrequentFood[]>
    listHabitAchievementReports(): Promise<HabitAchievementReportItem[]>
    listSettings(): Promise<SettingsData>
    listTodos(): Promise<TodoItem[]>
    saveEntry(entry: SaveEntryInput): Promise<SaveEntryResult>
    updateFixedTag(id: number, name: string): Promise<{ id: number }>
    updateHabit(id: number, name: string, weekdays: number[]): Promise<{ id: number }>
    updateTodoStatus(id: number, isDone: boolean): Promise<{ id: number }>
    updateTodo(id: number, todo: TodoInput): Promise<{ id: number }>
    updateEntry(entry: UpdateEntryInput): Promise<{ id: number; tagCount: number }>
  }
}
