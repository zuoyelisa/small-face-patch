import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Character } from '../types'
import type { RecentItem } from '../lib/recent'
import SavePreview from './SavePreview'

type Props = {
  characters: Character[]
  recent: RecentItem[]
  error: string
  busy: boolean
  onPickFile: (file: File) => void
  onClearRecent: () => void
}

export default function Home({ characters, recent, error, busy, onPickFile, onClearRecent }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [opened, setOpened] = useState<RecentItem | null>(null)
  const openedFile = useMemo(
    () => (opened ? new File([opened.blob], opened.name, { type: 'image/jpeg' }) : null),
    [opened],
  )
  const closePreview = useCallback(() => setOpened(null), [])

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  // On a failed load, put focus back on the button the message belongs to.
  useEffect(() => {
    if (error) buttonRef.current?.focus()
  }, [error])

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-safe pb-safe">
      <h1 ref={headingRef} tabIndex={-1} className="mt-8 text-3xl font-bold text-ink outline-none">
        小脸贴
      </h1>
      <p className="mt-2 text-base leading-relaxed text-ink-soft">
        用自己画的头像给照片里的家人遮脸，再分享到小红书。
      </p>

      <section className="mt-8 rounded-3xl bg-butter p-6">
        <div className="flex justify-center gap-2" aria-hidden="true">
          {characters.map((c) => (
            <img key={c.id} src={c.expressions[0].src} alt="" className="size-14 object-contain" />
          ))}
        </div>
        <button
          ref={buttonRef}
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          aria-describedby={error ? 'pick-error' : undefined}
          className="mt-6 min-h-14 w-full rounded-full bg-forest text-lg font-bold text-white disabled:opacity-70"
        >
          {busy ? '正在打开照片…' : '选择照片'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) onPickFile(file)
          }}
        />
        {error && (
          <p id="pick-error" role="alert" className="mt-3 text-base font-medium text-brick">
            {error}
          </p>
        )}
      </section>

      <p className="mt-3 text-sm text-ink-soft">照片只在这台手机上处理，不会上传，也不会保存原图。</p>

      {recent.length > 0 && (
        <section className="mt-10" aria-labelledby="recent-title">
          <div className="flex items-center justify-between">
            <h2 id="recent-title" className="text-lg font-bold text-ink">
              最近作品
            </h2>
            <button
              type="button"
              onClick={onClearRecent}
              className="min-h-11 rounded-full px-3 text-base font-medium text-ink-soft"
            >
              清除
            </button>
          </div>
          <ul className="mt-3 grid grid-cols-3 gap-2">
            {recent.map((item, i) => (
              <li key={item.id} className="aspect-square">
                <button
                  type="button"
                  onClick={() => setOpened(item)}
                  aria-label={`打开最近作品 ${i + 1}`}
                  className="size-full overflow-hidden rounded-2xl bg-peach"
                >
                  <img src={item.thumb} alt="" className="size-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-ink-soft">点开可以放大，重新保存或分享。</p>
        </section>
      )}

      {openedFile && <SavePreview file={openedFile} onClose={closePreview} />}
    </main>
  )
}
