import { useEffect, useMemo, useState } from 'react'
import type { DiaryAlbum } from '../../shared/albums'
import { formatEventNote } from '../../shared/eventNotes'
import { AlbumDialog } from './AlbumDialogs'

type PickerProps = {
  album: DiaryAlbum
  entries: EntryHistoryItem[]
  onClose: () => void
  onAdded: (count: number) => void
}

function candidate(entry: EntryHistoryItem) {
  const details = [
    entry.content, ...entry.eventNotes.map(formatEventNote), entry.bulletPoints,
    entry.breakfast, entry.lunch, entry.dinner, ...entry.tags,
  ].filter(Boolean).join('　')
  return {
    id: entry.id,
    date: entry.date,
    title: entry.title,
    preview: details.slice(0, 120) || (entry.hasMealPhotos ? '食事の写真あり' : ''),
    search: [entry.title, details].join('　').toLowerCase(),
  }
}

const PAGE_SIZE = 50

export function AlbumEntryPicker({ album, entries, onClose, onAdded }: PickerProps) {
  const [items, setItems] = useState<ReturnType<typeof candidate>[] | null>(null)
  const [keyword, setKeyword] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [selected, setSelected] = useState(new Set<number>())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const included = new Set(entries.map((entry) => entry.id))
    // 以前の旅行も選べるよう、通常の履歴一覧の100件制限を外す。写真本体は取得しない。
    window.logApp.listEntries({ resultLimit: null })
      .then((result) => {
        if (!cancelled) setItems(result.filter((entry) => !included.has(entry.id)).map(candidate))
      })
      .catch(() => { if (!cancelled) setError('日記を読み込めませんでした。もう一度開いてください。') })
    return () => { cancelled = true }
  }, [entries])

  const invalidRange = Boolean(start && end && start > end)
  const matches = useMemo(() => {
    const query = keyword.trim().toLowerCase()
    return (items ?? []).filter((entry) => (
      (!start || entry.date >= start) && (!end || entry.date <= end) && entry.search.includes(query)
    ))
  }, [items, keyword, start, end])
  const allSelected = matches.length > 0 && matches.every((entry) => selected.has(entry.id))

  const toggle = (ids: number[], checked: boolean) => {
    const next = new Set(selected)
    for (const id of ids) {
      if (checked) next.add(id)
      else next.delete(id)
    }
    setSelected(next)
  }

  const add = async () => {
    if (busy || !selected.size || invalidRange) return
    setBusy(true)
    setError('')
    try {
      const count = await window.logApp.changeAlbumEntries({
        albumId: album.id, entryIds: Array.from(selected), action: 'add',
      })
      onAdded(count)
    } catch {
      setError('追加できませんでした。選択した日記を確認して、もう一度お試しください。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AlbumDialog title="日記を追加" busy={busy} onClose={onClose}>
      <p>「{album.name}」に追加する日記を選んでください。</p>
      <div className="album-filters" onChange={() => setLimit(PAGE_SIZE)}>
        <label className="field">
          <span>キーワード</span>
          <input
            type="search"
            data-initial-focus
            placeholder="タイトル・本文・タグなど"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </label>
        <label className="field">
          <span>開始日</span>
          <input type="date" value={start} onChange={(event) => setStart(event.target.value)} />
        </label>
        <label className="field">
          <span>終了日</span>
          <input type="date" value={end} onChange={(event) => setEnd(event.target.value)} />
        </label>
      </div>
      <div className="album-toolbar">
        <label>
          <input
            type="checkbox"
            disabled={!matches.length || busy}
            checked={allSelected}
            onChange={() => toggle(matches.map((entry) => entry.id), !allSelected)}
          />
          検索結果をすべて選択（{matches.length}件）
        </label>
        <button className="album-link" type="button" onClick={() => {
          setKeyword('')
          setStart('')
          setEnd('')
          setLimit(PAGE_SIZE)
        }}>条件をクリア</button>
      </div>
      <div className="album-candidates">
        {invalidRange ? (
          <p role="alert" className="album-error">開始日は終了日以前の日付にしてください。</p>
        ) : !items ? (
          !error && <p role="status">日記を読み込んでいます…</p>
        ) : !items.length ? (
          <p>追加できる日記がありません。保存済みで、このアルバムに入っていない日記が表示されます。</p>
        ) : !matches.length ? (
          <p>条件に合う日記がありません。</p>
        ) : matches.slice(0, limit).map((entry) => (
          <label key={entry.id}>
            <input
              type="checkbox"
              disabled={busy}
              checked={selected.has(entry.id)}
              onChange={(event) => toggle([entry.id], event.target.checked)}
            />
            <time>{entry.date}</time>
            <span>
              <strong>{entry.title}</strong>
              {entry.preview && <span>{entry.preview}</span>}
            </span>
          </label>
        ))}
        {matches.length > limit && (
          <button className="album-link" type="button" onClick={() => setLimit(limit + PAGE_SIZE)}>さらに表示</button>
        )}
      </div>
      {error && <p role="alert" className="album-error">{error}</p>}
      <div className="album-actions">
        {!!selected.size && (
          <button className="album-link" type="button" onClick={() => setSelected(new Set())} disabled={busy}>
            選択を解除
          </button>
        )}
        <button type="button" className="secondary-button" onClick={onClose} disabled={busy}>キャンセル</button>
        <button type="button" className="album-primary" onClick={() => void add()} disabled={!selected.size || busy || invalidRange}>
          {busy ? '追加中…' : `${selected.size}件を追加`}
        </button>
      </div>
    </AlbumDialog>
  )
}
