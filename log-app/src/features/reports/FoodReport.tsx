import { useState } from 'react'
import type { FoodFilter, FoodPeriod } from '../../shared/foodFrequency'
import { MEAL_KEYS, MEAL_LABELS } from '../../shared/meals'
import { useFrequentFoods } from '../../shared/useFrequentFoods'
import './foodReport.css'

const filters = ['all', ...MEAL_KEYS] as const
const pageSize = 10

export function FoodReport({ isActive, revision }: { isActive: boolean; revision: number }) {
  const [filter, setFilter] = useState<FoodFilter>('all')
  const [days, setDays] = useState<FoodPeriod>(0)
  const [limit, setLimit] = useState(pageSize)
  const { foods, error } = useFrequentFoods(filter, days, isActive, revision)

  return (
    <section className="food-report" aria-labelledby="food-report-title">
      <div className="food-report-heading">
        <h3 id="food-report-title">よく食べるもの</h3>
        <select
          aria-label="食事の集計期間"
          value={days}
          onChange={(event) => {
            setDays(Number(event.target.value) as FoodPeriod)
            setLimit(pageSize)
          }}
        >
          <option value={0}>全期間</option>
          <option value={7}>直近7日間</option>
          <option value={30}>直近30日間</option>
          <option value={90}>直近90日間</option>
        </select>
      </div>
      <div className="food-filters" role="group" aria-label="食事の種類">
        {filters.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === filter}
            onClick={() => {
              setFilter(key)
              setLimit(pageSize)
            }}
          >
            {key === 'all' ? 'すべて' : MEAL_LABELS[key]}
          </button>
        ))}
      </div>

      {error || !foods?.length ? (
        <p className="food-report-message" role="status">
          {error || (!foods ? '集計中…' : days || filter !== 'all'
            ? 'この条件に合う食事の記録はありません。'
            : '日記の食事欄に料理名を入力して保存すると、ここに回数が表示されます。')}
        </p>
      ) : (
        <>
          <table className="food-ranking" aria-label="料理別の記録回数">
            <thead>
              <tr><th>順位</th><th>料理名</th><th>記録回数</th><th>最後に食べた日</th></tr>
            </thead>
            <tbody>
              {foods.slice(0, limit).map((food, index) => (
                <tr key={food.name}>
                  <td>{index + 1}</td>
                  <th scope="row">{food.name}</th>
                  <td>
                    <div className="food-count">
                      <span aria-hidden="true">
                        <span style={{ width: `${100 * food.count / foods[0].count}%` }} />
                      </span>
                      <strong>{food.count.toLocaleString()}回</strong>
                    </div>
                  </td>
                  <td><time dateTime={food.lastDate}>{food.lastDate.replace(/-/g, '/')}</time></td>
                </tr>
              ))}
            </tbody>
          </table>
          {foods.length > limit && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => setLimit(limit + pageSize)}
            >
              さらに表示（残り{foods.length - limit}品）
            </button>
          )}
        </>
      )}
      <p className="food-report-hint">
        料理名は「、」やカンマ、改行で区切ってください。同じ日の同じ食事では、同じ料理を1回と数えます。写真だけの記録は含みません。
      </p>
    </section>
  )
}
