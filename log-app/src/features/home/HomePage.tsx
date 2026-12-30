import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { DiaryAlbum } from '../../shared/albums'
import { getTodayString } from '../../shared/date'
import type { HomeSummary } from '../../shared/home'
import { JournalIcon } from '../../shared/JournalIcon'
import { MEAL_KEYS, MEAL_LABELS } from '../../shared/meals'
import type { DiaryDateRequest } from '../../shared/types'
import { AlbumCover } from '../albums/AlbumCover'
import { EntryReader } from '../history/EntryReader'
import { HomeScenery } from './HomeScenery'
import './home.css'

type HomePageProps = {
  memoDialogOpen: boolean
  onOpenDiary: (date: string, section?: DiaryDateRequest['section']) => void
  onOpenMemos: (date: string) => void
  onOpenAlbums: (id: number | null) => void
  onOpenHistory: () => void
  onOpenTodos: () => void
}

function dayLabel(date: string) {
  return new Date(date + 'T00:00:00').toLocaleDateString('ja-JP', { dateStyle: 'full' })
}

function DayReader({ date, onClose }: { date: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [entries, setEntries] = useState<EntryHistoryItem[] | null>(null)
  const [error, setError] = useState(false)
  const [expanded, setExpanded] = useState<number[]>([])

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  useEffect(() => {
    let cancelled = false
    window.logApp.listEntries({ startDate: date, endDate: date, resultLimit: null })
      .then((items) => { if (!cancelled) setEntries(items) })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [date])

  return (
    <dialog ref={ref} className="day-reader" onCancel={onClose} aria-labelledby="day-reader-title">
      <div className="home-heading">
        <h2 id="day-reader-title">{dayLabel(date)}</h2>
        <button type="button" onClick={onClose}>閉じる</button>
      </div>
      {error ? <p role="alert">日記を読み込めませんでした。</p>
        : !entries ? <p role="status">読み込み中…</p>
        : !entries.length ? <p>この日の日記はありません。</p>
        : entries.map((entry) => (
          <article key={entry.id} className="history-item">
            <EntryReader
              entry={entry}
              isDetailOpen={expanded.includes(entry.id)}
              onToggle={() => setExpanded((ids) => ids.includes(entry.id)
                ? ids.filter((id) => id !== entry.id) : [...ids, entry.id])}
            />
          </article>
        ))}
    </dialog>
  )
}

export function HomePage({
  memoDialogOpen, onOpenDiary, onOpenMemos, onOpenAlbums, onOpenHistory, onOpenTodos,
}: HomePageProps) {
  const [today, setToday] = useState(getTodayString)
  const [summary, setSummary] = useState<HomeSummary | null>(null)
  const [albums, setAlbums] = useState<DiaryAlbum[]>([])
  const [readDate, setReadDate] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const refreshDate = () => setToday(getTodayString())
    const timer = window.setInterval(refreshDate, 30000)
    window.addEventListener('focus', refreshDate)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshDate)
    }
  }, [])

  useEffect(() => {
    if (memoDialogOpen) return
    let cancelled = false
    setFailed(false)
    Promise.all([window.logApp.getHomeSummary(today), window.logApp.listAlbums()])
      .then(([result, items]) => {
        if (cancelled) return
        setSummary(result)
        setAlbums(items.slice(0, 3))
      })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [today, memoDialogOpen, revision])

  if (failed) return (
    <section className="home-panel" role="alert">
      ホームを読み込めませんでした。
      <button type="button" onClick={() => setRevision(revision + 1)}>再読み込み</button>
    </section>
  )
  if (!summary || summary.date !== today) return <p role="status">読み込み中…</p>

  const saved = summary.entryCount > 0
  const { hasDraft } = summary
  return (
    <div className="home-page">
      <section className="home-welcome">
        <HomeScenery />
        <div className="home-copy">
          <time dateTime={today}><JournalIcon name="date" />{dayLabel(today)}</time>
          <h2>{hasDraft ? '日記の続きを書きませんか？' : saved ? '今日の日記を残しました' : '今日はどんな一日でしたか？'}</h2>
          <p>{saved ? `今日の日記は${summary.entryCount}件です。` : hasDraft ? 'この端末に下書きがあります。' : 'ひとことでも、気分だけでも残せます。'}</p>
          <div className="home-actions">
            <button type="button" onClick={() => onOpenDiary(getTodayString())}>
              <JournalIcon name="pen" />{hasDraft ? '続きを書く' : saved ? 'もう1件書く' : '日記を書く'}
            </button>
            {saved && <button type="button" onClick={() => setReadDate(today)}>今日の日記を読む</button>}
          </div>
        </div>
      </section>

      <section className="home-stats" aria-label="記録の状況">
        <button type="button" onClick={() => onOpenMemos(today)}>
          <i><JournalIcon name="quick" /></i>
          <span>今日のメモ<strong>{summary.memoCount} 件</strong></span>
        </button>
        <button type="button" onClick={() => onOpenDiary(today, 'habits')}>
          <i><JournalIcon name="habits" /></i>
          <span>今日の習慣<strong>{summary.scheduled ? `${summary.done} / ${summary.scheduled} 達成` : '予定なし'}</strong></span>
        </button>
        <button type="button" onClick={() => onOpenDiary(today, 'meals')}>
          <i><JournalIcon name="meals" /></i>
          <span>今日の食事<strong className="home-meals">
            {MEAL_KEYS.map((key) => (
              <span key={key} className={summary.meals.includes(key) ? 'recorded' : ''}
                aria-label={MEAL_LABELS[key] + (summary.meals.includes(key) ? ' 記録済み' : ' 未記録')}>
                {MEAL_LABELS[key][0]}
              </span>
            ))}
          </strong></span>
        </button>
        <button type="button" onClick={onOpenTodos}>
          <i><JournalIcon name="todos" /></i>
          <span>未完了のToDo<strong>{summary.openTodos} 件</strong></span>
        </button>
      </section>

      <div className="home-columns">
        <section className="home-panel">
          <div className="home-heading"><h2><JournalIcon name="pen" />下書き</h2></div>
          {summary.drafts.length ? summary.drafts.map((item) => (
            <button type="button" key={item.date} className="home-row" onClick={() => onOpenDiary(item.date)}>
              <span><time dateTime={item.date}>{dayLabel(item.date)}</time>
                <small>{new Date(item.updatedAt).toLocaleTimeString('ja-JP', { timeStyle: 'short' })} 更新</small>
                <strong>{item.preview}</strong>
              </span>
              <JournalIcon name="right" />
            </button>
          )) : <p>書きかけの日記はここに自動で保存されます。</p>}
        </section>
        <section className="home-panel">
          <div className="home-heading">
            <h2><JournalIcon name="history" />{summary.onThisDay ? '過去の今日' : '最近の日記'}</h2>
            <button type="button" onClick={onOpenHistory}>履歴を見る <JournalIcon name="right" /></button>
          </div>
          {summary.memories.length ? summary.memories.map((item) => (
            <button type="button" key={item.date} className="home-row" onClick={() => setReadDate(item.date)}>
              <span><time dateTime={item.date}>{dayLabel(item.date)}</time><strong>{item.preview}</strong></span>
              <JournalIcon name="right" />
            </button>
          )) : <p>昨日までの日記を、ここから読み返せます。</p>}
        </section>
      </div>

      <section className="home-panel">
        <div className="home-heading">
          <h2><JournalIcon name="albums" />最近のアルバム</h2>
          <button type="button" onClick={() => onOpenAlbums(null)}>
            {albums.length ? 'すべて見る' : 'アルバムを開く'} <JournalIcon name="right" />
          </button>
        </div>
        {albums.length ? (
          <div className="home-albums">
            {albums.map((album) => (
              <button key={album.id} type="button" onClick={() => onOpenAlbums(album.id)}>
                <AlbumCover color={album.color} />
                <span><strong>{album.name}</strong>{album.count} 件の日記</span>
              </button>
            ))}
          </div>
        ) : <p>旅行や趣味など、テーマごとに日記をまとめられます。</p>}
      </section>
      {readDate && <DayReader date={readDate} onClose={() => setReadDate(null)} />}
    </div>
  )
}
