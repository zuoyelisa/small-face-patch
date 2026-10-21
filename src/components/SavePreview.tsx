import { useEffect, useMemo, useRef } from 'react'
import { canShareFiles, downloadFile, shareFile } from '../lib/export'

type Props = {
  file: File
  onClose: () => void
}

/**
 * Full-screen view of a finished image. Long-pressing it in iPhone Safari offers
 * 「存储到"照片"」, which a download can't do: downloads go to the Files app.
 * Over https the share sheet is offered too (存储图像 / 小红书).
 */
export default function SavePreview({ file, onClose }: Props) {
  const url = useMemo(() => URL.createObjectURL(file), [file])
  const headingRef = useRef<HTMLHeadingElement>(null)
  const canShare = canShareFiles()

  useEffect(() => () => URL.revokeObjectURL(url), [url])

  // Move focus in on open, and back to whatever opened it on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    headingRef.current?.focus()
    return () => opener?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-title"
      className="fixed inset-0 z-10 flex flex-col bg-ink pt-safe pb-safe"
    >
      <h2
        id="save-title"
        ref={headingRef}
        tabIndex={-1}
        className="px-6 pt-4 text-center text-lg font-bold leading-relaxed text-white outline-none"
      >
        长按图片，选择「存储到“照片”」
      </h2>
      <div className="flex min-h-0 flex-1 items-center justify-center p-4">
        <img
          src={url}
          alt="做好的图片"
          className="max-h-full max-w-full rounded-2xl object-contain"
          style={{ WebkitTouchCallout: 'default' }}
        />
      </div>
      <div className="flex gap-3 px-4">
        <button
          type="button"
          onClick={() => (canShare ? shareFile(file).catch(() => {}) : downloadFile(file))}
          className="min-h-14 flex-1 rounded-full border-2 border-white text-lg font-medium text-white"
        >
          {canShare ? '分享' : '下载文件'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-14 flex-1 rounded-full bg-white text-lg font-bold text-ink"
        >
          返回
        </button>
      </div>
    </div>
  )
}
