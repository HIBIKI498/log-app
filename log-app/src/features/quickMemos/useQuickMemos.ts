import { useEffect, useState } from 'react'
import type { QuickMemoList } from '../../shared/quickMemos'

export function useQuickMemos(date: string, active = true) {
  const [result, setResult] = useState<QuickMemoList | null>(null)
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (!active) return
    let cancelled = false
    setError(false)
    window.logApp.listQuickMemos(date)
      .then((value) => {
        if (!cancelled) setResult(value)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => { cancelled = true }
  }, [active, date, revision])

  return { result, error, reload: () => setRevision((previous) => previous + 1) }
}
