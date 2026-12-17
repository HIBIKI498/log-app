export const MEAL_KEYS = ['breakfast', 'lunch', 'dinner'] as const
export type Meal = typeof MEAL_KEYS[number]
export const MEAL_LABELS = { breakfast: '朝食', lunch: '昼食', dinner: '夕食' }

// 未指定の食事は変更しない。null は写真の削除を表す。
export type MealPhotos = Partial<Record<Meal, string | null>>
export const PHOTO_PREFIX = 'data:image/jpeg;base64,'
export const PHOTO_MAX_EDGE = 1920
export const PHOTO_MAX_BYTES = 6 * 1024 * 1024
