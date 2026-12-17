import { useEffect, useState } from 'react'
import type { FoodFilter, FoodPeriod, FrequentFood } from './foodFrequency'

export function useFrequentFoods(filter: FoodFilter, days: FoodPeriod, active: boolean, revision = 0) {
  const [foods, setFoods] = useState<FrequentFood[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!active) return
    let current = true
    setFoods(null)
    setError('')
    window.logApp.listFrequentFoods(filter, days)
      .then((result) => {
        if (current) setFoods(result)
      })
      .catch(() => {
        if (current) setError('食事の記録を読み込めませんでした。')
      })
    return () => { current = false }
  }, [active, filter, days, revision])

  return { foods, error }
}
