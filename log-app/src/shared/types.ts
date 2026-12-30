export type FeaturePageProps = {
  isActive: boolean
}

export type DiaryDateRequest = {
  date: string
  requestId: number
  section?: 'quick' | 'meals' | 'habits'
}

export type SettingsItem = {
  id: number
  name: string
}

export type HabitSetting = SettingsItem & {
  weekdays: number[]
}

export type FixedTagSetting = SettingsItem & {
  isFixed: boolean
}
