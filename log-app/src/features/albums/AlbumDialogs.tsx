import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { ALBUM_COLORS, ALBUM_NAME_LIMIT, type AlbumColor, type DiaryAlbum } from '../../shared/albums'
import { AlbumCover } from './AlbumCover'

type DialogProps = {
  title: string
  onClose: () => void
  busy: boolean
  children: ReactNode
}

export function AlbumDialog({ title, busy, onClose, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    element.querySelector<HTMLElement>('[data-initial-focus]')?.focus()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="album-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
    >
      <div className="album-toolbar">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="album-link" disabled={busy} onClick={onClose} aria-label="閉じる">×</button>
      </div>
      {children}
    </dialog>
  )
}

const colorLabels = { blue: '青', green: '緑', orange: 'オレンジ', pink: 'ピンク', purple: '紫' }
const coverLabels = { blue: '山並み', green: '古都', orange: '夕暮れの海', pink: '桜', purple: '夜景' }

type AlbumEditorProps = {
  album?: DiaryAlbum
  entry?: EntryHistoryItem
  onClose: () => void
  onSaved: (id: number, name: string) => void
}

export function AlbumEditor({ album, entry, onClose, onSaved }: AlbumEditorProps) {
  const [name, setName] = useState(album?.name ?? '')
  const [color, setColor] = useState<AlbumColor>(album?.color ?? 'blue')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    if (!name.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      const id = await window.logApp.saveAlbum({ id: album?.id, name, color, entryId: entry?.id })
      if (id === null) {
        setError('同じ名前のアルバムがあります。別の名前を入力してください。')
        return
      }
      onSaved(id, name.trim())
    } catch {
      setError('アルバムを保存できませんでした。もう一度お試しください。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AlbumDialog title={album ? 'アルバムを編集' : 'アルバムを作成'} busy={busy} onClose={onClose}>
      <form className="album-editor" onSubmit={(event) => { event.preventDefault(); void save() }}>
        {entry && <p>「{entry.title}」を新しいアルバムに追加します。</p>}
        <label className="field">
          <span>アルバム名</span>
          <input
            data-initial-focus
            value={name}
            onChange={(event) => { setName(event.target.value); setError('') }}
            maxLength={ALBUM_NAME_LIMIT}
            placeholder="例：京都旅行"
            disabled={busy}
          />
        </label>
        <fieldset className="album-colors" disabled={busy}>
          <legend>表紙 · {coverLabels[color]}</legend>
          {ALBUM_COLORS.map((choice) => (
            <button
              key={choice}
              type="button"
              aria-label={colorLabels[choice]}
              title={coverLabels[choice]}
              aria-pressed={color === choice}
              onClick={() => setColor(choice)}
            >
              <AlbumCover color={choice} />
            </button>
          ))}
        </fieldset>
        {error && <p className="album-error" role="alert">{error}</p>}
        <div className="album-actions">
          <button type="button" className="secondary-button" disabled={busy} onClick={onClose}>キャンセル</button>
          <button className="album-primary" disabled={busy || !name.trim()}>
            {album ? '変更を保存' : entry ? '作成して追加' : '作成する'}
          </button>
        </div>
      </form>
    </AlbumDialog>
  )
}

type EntryAlbumDialogProps = {
  entry: EntryHistoryItem
  onClose: () => void
  onAdded: (name: string) => void
}

// 履歴の1件から既存のアルバムを選ぶか、最初の日記として新規作成する。
export function EntryAlbumDialog({ entry, onClose, onAdded }: EntryAlbumDialogProps) {
  const [albums, setAlbums] = useState<DiaryAlbum[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    window.logApp.listAlbums(entry.id)
      .then((result) => { if (!cancelled) setAlbums(result) })
      .catch(() => { if (!cancelled) setError('アルバムを読み込めませんでした。') })
    return () => { cancelled = true }
  }, [entry.id])

  const add = async (album: DiaryAlbum) => {
    if (busy || album.containsEntry) return
    setBusy(true)
    try {
      await window.logApp.changeAlbumEntries({ albumId: album.id, entryIds: [entry.id], action: 'add' })
      onAdded(album.name)
    } catch {
      setError('日記を追加できませんでした。もう一度お試しください。')
    } finally {
      setBusy(false)
    }
  }

  if (creating || albums?.length === 0) {
    return (
      <AlbumEditor
        entry={entry}
        onClose={() => creating ? setCreating(false) : onClose()}
        onSaved={(_, name) => onAdded(name)}
      />
    )
  }

  return (
    <AlbumDialog title="アルバムに追加" busy={busy} onClose={onClose}>
      <p>{entry.date} · {entry.title}</p>
      {!albums && !error && <p role="status">読み込み中…</p>}
      {error && <p role="alert" className="album-error">{error}</p>}
      {albums && (
        <>
          <div className="album-choices">
            {albums.map((album) => (
              <button
                key={album.id}
                type="button"
                disabled={busy || album.containsEntry}
                onClick={() => void add(album)}
              >
                <AlbumCover color={album.color} />
                <strong>{album.name}</strong>
                <span>{album.containsEntry ? '追加済み' : '追加'}</span>
              </button>
            ))}
          </div>
          <button type="button" className="secondary-button" disabled={busy} onClick={() => setCreating(true)}>
            ＋ 新しいアルバムを作成
          </button>
        </>
      )}
    </AlbumDialog>
  )
}
