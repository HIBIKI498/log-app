export const ALBUM_COLORS = ['blue', 'green', 'orange', 'pink', 'purple'] as const
export type AlbumColor = typeof ALBUM_COLORS[number]
export const ALBUM_NAME_LIMIT = 80

export type DiaryAlbum = {
  id: number
  name: string
  color: AlbumColor
  count: number
  firstDate: string | null
  lastDate: string | null
  containsEntry: boolean
}

export type AlbumInput = {
  name: string
  color: AlbumColor
  id?: number
  entryId?: number
}

export type AlbumChange = {
  albumId: number
  action: 'add' | 'remove'
  entryIds: number[]
}
