import type Konva from 'konva'

export type ShareResult = 'shared' | 'cancelled'

export function canShareFiles(): boolean {
  try {
    const probe = new File([''], 'probe.jpg', { type: 'image/jpeg' })
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [probe] })
  } catch {
    return false
  }
}

/**
 * Renders the stage to a full-size JPEG. Everything here is synchronous on purpose:
 * Safari only opens the share sheet if navigator.share is called straight from the tap.
 * Re-encoding through a canvas also drops all EXIF data, including GPS location.
 */
export function exportStage(stage: Konva.Stage, pixelRatio: number) {
  const canvas = stage.toCanvas({ pixelRatio })
  const blob = dataUrlToBlob(canvas.toDataURL('image/jpeg', 0.92))
  const file = new File([blob], fileName(), { type: 'image/jpeg' })
  return { file, canvas }
}

/** Opens the system share sheet ("存储图像" saves to Photos, or pick 小红书). Needs HTTPS. */
export async function shareFile(file: File): Promise<ShareResult> {
  try {
    await navigator.share({ files: [file] })
    return 'shared'
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
    throw err
  }
}

/** Saves as a file download. On iPhone this lands in the Files app, not Photos. */
export function downloadFile(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [head, body] = dataUrl.split(',')
  const type = head.match(/data:(.*?);/)?.[1] ?? 'image/jpeg'
  const bytes = atob(body)
  const out = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++) out[i] = bytes.charCodeAt(i)
  return new Blob([out], { type })
}

function fileName() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `facemask-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.jpg`
}
