import { useEffect, useState } from 'react'
import type { DiaryAlbum } from '../../shared/albums'
import { DeleteConfirmationModal } from '../../shared/DeleteConfirmationModal'
import type { FeaturePageProps } from '../../shared/types'
import { EntryReader } from '../history/EntryReader'
import { AlbumCover, AlbumPeriod } from './AlbumCover'
import { AlbumEditor } from './AlbumDialogs'
import { AlbumEntryPicker } from './AlbumEntryPicker'
import './albums.css'

type Action = 'edit' | 'add' | 'delete' | { remove: EntryHistoryItem }

export function AlbumsPage({ isActive, initialId }: FeaturePageProps & { initialId: number | null }) {
  const [albums, setAlbums] = useState<DiaryAlbum[]>([])
  const [albumId, setAlbumId] = useState<number | null>(initialId)
  const [entries, setEntries] = useState<EntryHistoryItem[]>([])
  const [expanded, setExpanded] = useState<number[]>([])
  const [action, setAction] = useState<Action | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const album = albums.find((item) => item.id === albumId)

  useEffect(() => {
    if (!isActive) return
    let cancelled = false
    setLoading(true)
    setFailed(false)
    Promise.all([
      window.logApp.listAlbums(),
      albumId === null ? [] : window.logApp.listEntries({ albumId, resultLimit: null }),
    ]).then(([result, diaries]) => {
      if (cancelled) return
      setAlbums(result)
      // 履歴は新しい順。アルバムでは旅行の初日から順に読めるようにする。
      setEntries([...diaries].reverse())
      if (albumId !== null && !result.some((item) => item.id === albumId)) setAlbumId(null)
    }).catch(() => {
      if (!cancelled) setFailed(true)
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [isActive, albumId, revision])

  useEffect(() => {
    if (!isActive) {
      setExpanded([])
      setNotice('')
      setError('')
    }
  }, [isActive])

  const open = (id: number | null, message = '') => {
    setAction(null)
    setAlbumId(id)
    setNotice(message)
    setError('')
    setExpanded([])
    setLoading(true)
    setRevision((value) => value + 1)
    window.scrollTo({ top: 0 })
  }

  const remove = async () => {
    if (busy || !album || !action) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (action === 'delete') {
        await window.logApp.deleteAlbum(album.id)
        open(null, 'アルバムを削除しました。日記は履歴に残っています。')
      } else if (typeof action === 'object') {
        await window.logApp.changeAlbumEntries({
          albumId: album.id, entryIds: [action.remove.id], action: 'remove',
        })
        open(album.id, 'アルバムから外しました。日記は履歴に残っています。')
      }
    } catch {
      setError('変更を保存できませんでした。もう一度お試しください。')
    } finally {
      setAction(null)
      setBusy(false)
    }
  }

  if (!isActive) return null
  if (loading) return <section className="albums-page" role="status">アルバムを読み込んでいます…</section>
  if (failed) return (
    <section className="albums-page">
      <p role="alert">アルバムを読み込めませんでした。</p>
      <button className="secondary-button" type="button" onClick={() => open(albumId)}>再読み込み</button>
    </section>
  )

  return (
    <section className="albums-page">
      {album ? (
        <>
          <button type="button" className="album-link album-back" onClick={() => open(null)}>
            ← アルバム一覧
          </button>
          <div className="album-intro">
            <AlbumCover color={album.color} />
            <div className="album-info">
              <h2>{album.name}</h2>
              <div className="album-meta"><span>日記 {album.count}件</span><AlbumPeriod album={album} /></div>
              <div className="album-actions">
                <button type="button" className="album-link" onClick={() => setAction('edit')}>編集</button>
                <button type="button" className="album-link album-danger" onClick={() => setAction('delete')}>アルバムを削除</button>
              </div>
            </div>
            <button type="button" className="album-primary" onClick={() => setAction('add')}>＋ 日記を追加</button>
          </div>
        </>
      ) : (
        <div className="section-heading">
          <div>
            <h2>アルバム</h2>
            <p className="section-description">旅行やテーマごとに、日記をまとめて読み返せます。</p>
          </div>
          <button type="button" className="album-primary" onClick={() => setAction('edit')}>＋ アルバムを作成</button>
        </div>
      )}
      {notice && <p className="album-notice" role="status">{notice}</p>}
      {error && <p className="album-error" role="alert">{error}</p>}

      {!album && !albums.length && (
        <div className="album-empty">
          <div className="album-sample" aria-hidden="true">
            <AlbumCover color="green" />
            <AlbumCover color="blue" />
          </div>
          <h3>最初のアルバムを作りましょう</h3>
          <p>「京都旅行」などの名前を付けて、保存済みの日記を選んでください。</p>
        </div>
      )}
      {!album && albums.length > 0 && (
        <div className="album-grid">
          {albums.map((item) => (
            <button type="button" key={item.id} className="album-card" onClick={() => open(item.id)}>
              <AlbumCover color={item.color} />
              <span className="album-card-body">
                <strong>{item.name}</strong>
                <span className="album-meta"><span>日記 {item.count}件</span><AlbumPeriod album={item} /></span>
              </span>
            </button>
          ))}
        </div>
      )}
      {album && !entries.length && (
        <div className="album-empty">
          <h3>まだ日記がありません</h3>
          <p>「日記を追加」から、日付やキーワードで絞り込んでまとめて追加できます。</p>
        </div>
      )}
      {album && entries.length > 0 && (
        <div className="history-list">
          {entries.map((entry) => (
            <article key={entry.id} className="history-item">
              <EntryReader
                entry={entry}
                isDetailOpen={expanded.includes(entry.id)}
                onToggle={() => setExpanded((ids) => ids.includes(entry.id)
                  ? ids.filter((id) => id !== entry.id) : [...ids, entry.id])}
              >
                <button type="button" className="secondary-button" onClick={() => setAction({ remove: entry })}>
                  アルバムから外す
                </button>
              </EntryReader>
            </article>
          ))}
        </div>
      )}

      {action === 'edit' && (
        <AlbumEditor album={album} onClose={() => setAction(null)} onSaved={(id) => open(id)} />
      )}
      {album && action === 'add' && (
        <AlbumEntryPicker
          album={album}
          entries={entries}
          onClose={() => setAction(null)}
          onAdded={(count) => open(album.id, `${count}件の日記を追加しました。`)}
        />
      )}
      {album && action && (action === 'delete' || typeof action === 'object') && (
        <DeleteConfirmationModal
          title={action === 'delete' ? 'アルバムを削除しますか？' : 'アルバムから外しますか？'}
          description={action === 'delete'
            ? `「${album.name}」を削除します。日記と写真は履歴やほかのアルバムに残ります。`
            : `「${action.remove.title}」を「${album.name}」から外します。日記と写真は履歴に残ります。`}
          confirmLabel={action === 'delete' ? '削除する' : '外す'}
          isDeleting={busy}
          onCancel={() => setAction(null)}
          onConfirm={() => void remove()}
        />
      )}
    </section>
  )
}
