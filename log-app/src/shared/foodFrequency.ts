import { MEAL_KEYS, type Meal } from './meals.ts'

export type FoodFilter = Meal | 'all'
export type FoodPeriod = 0 | 7 | 30 | 90
export type FrequentFood = {
  name: string
  count: number
  lastDate: string
}

type MealRecord = Record<Meal, string> & { date: string }

function foodKey(name: string) {
  return name.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase()
}

// 食事欄は自由入力。料理名の中の空白や「1/2」などの分量はそのまま残す。
function foodNames(text: string) {
  return text.split(/[、,，;；\r\n]+/).map((part) => part.trim().replace(/^・\s*/, ''))
}

const emptyMeal = /^(?:[-ー―—]+|(?:朝食|昼食|夕食|朝|昼|夜)?(?:なし|無し|ぬき|抜き|食べてない|食べなかった)|未記入|未設定)$/u

export function includesFood(text: string, name: string) {
  const key = foodKey(name)
  return foodNames(text).some((item) => foodKey(item) === key)
}

export function appendFood(text: string, name: string) {
  if (includesFood(text, name)) return text
  const separator = !text.trim() || /[、,，;；\r\n]\s*$/.test(text) ? '' : '、'
  return text + separator + name
}

export function rankFoods(records: MealRecord[], filter: FoodFilter): FrequentFood[] {
  const items = new Map<string, { name: string; lastDate: string; meals: Set<string> }>()
  const slots = filter === 'all' ? MEAL_KEYS : [filter]

  for (const record of records) {
    for (const slot of slots) {
      for (const name of foodNames(record[slot])) {
        const key = foodKey(name)
        if (!key || emptyMeal.test(key)) continue
        const item = items.get(key) ?? { name, lastDate: record.date, meals: new Set<string>() }
        // 同日に複数の日記があっても、同じ食事の同じ料理は1回だけ数える。
        item.meals.add(record.date + '/' + slot)
        if (record.date > item.lastDate) {
          item.name = name
          item.lastDate = record.date
        }
        items.set(key, item)
      }
    }
  }

  const collator = new Intl.Collator('ja')
  return Array.from(items.values(), ({ name, lastDate, meals }) => ({
    name, lastDate, count: meals.size,
  })).sort((a, b) =>
    b.count - a.count || b.lastDate.localeCompare(a.lastDate) || collator.compare(a.name, b.name),
  )
}
