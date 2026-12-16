import { PHOTO_MAX_BYTES, PHOTO_MAX_EDGE, PHOTO_PREFIX, type Meal, type MealPhotos } from '../../shared/meals'

export type MealPhotoDraft = {
  changes: MealPhotos
  reading?: Meal
  error?: { meal: Meal; message: string }
}

export const ACCEPTED_PHOTOS = ['image/jpeg', 'image/png', 'image/webp']

// 元ファイルのパスや位置情報を保存せず、表示用の画像だけを日記に渡す。
export async function prepareMealPhoto(file: File) {
  if (!ACCEPTED_PHOTOS.includes(file.type)) {
    throw new Error('JPEG・PNG・WebP の画像を選んでください。')
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('20MB以下の画像を選んでください。')
  }

  const image = await createImageBitmap(file).catch(() => {
    throw new Error('画像を読み込めません。別の画像を選んでください。')
  })
  try {
    const scale = Math.min(1, PHOTO_MAX_EDGE / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('画像の変換に失敗しました。')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const photo = canvas.toDataURL('image/jpeg', 0.86)
    if (!photo.startsWith(PHOTO_PREFIX) || photo.length > PHOTO_PREFIX.length + Math.ceil(PHOTO_MAX_BYTES / 3) * 4) {
      throw new Error('画像を変換できません。小さい画像を選んでください。')
    }
    return photo
  } finally {
    image.close()
  }
}
