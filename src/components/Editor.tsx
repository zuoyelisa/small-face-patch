import { useCallback, useEffect, useRef, useState } from 'react'
import Konva from 'konva'
import { Stage, Layer, Image as KonvaImage, Transformer } from 'react-konva'
import type { Accessory, Character, Expression, Photo, Sticker } from '../types'
import { loadAvatar } from '../lib/image'
import { placementFor } from '../lib/accessories'
import { canShareFiles, exportStage, shareFile } from '../lib/export'
import { addRecent, type RecentItem } from '../lib/recent'
import { readJSON, writeJSON } from '../lib/storage'
import AccessoryTray from './AccessoryTray'
import AvatarTray from './AvatarTray'
import SavePreview from './SavePreview'
import StickerNode from './StickerNode'
import undoIcon from '../assets/icons/undo.svg'

// Lets a second finger be detected while the first one is dragging.
Konva.hitOnDragEnabled = true

const HINT_KEY = 'facemask.hintSeen'
const MAX_UNDO = 30
/** A new accessory placed without a face is this fraction of the photo's width. */
const LOOSE_ACCESSORY_SCALE = 0.3

type Props = {
  photo: Photo
  characters: Character[]
  accessories: Accessory[]
  onBack: () => void
  onExported: (recent: RecentItem[]) => void
}

type Pinch = { dist: number; angle: number; start: Sticker }

export default function Editor({ photo, characters, accessories, onBack, onExported }: Props) {
  const [stickers, setStickers] = useState<Sticker[]>([])
  const [past, setPast] = useState<Sticker[][]>([])
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [area, setArea] = useState({ width: 0, height: 0 })
  const [showHint, setShowHint] = useState(false)
  const [toast, setToast] = useState('')
  const [previewFile, setPreviewFile] = useState<File | null>(null)
  const closePreview = useCallback(() => setPreviewFile(null), [])

  const headingRef = useRef<HTMLHeadingElement>(null)
  const areaRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const handlesLayerRef = useRef<Konva.Layer>(null)
  const transformerRef = useRef<Konva.Transformer>(null)
  const nodes = useRef(new Map<string, Konva.Group>())
  const stickersRef = useRef(stickers)
  const pinch = useRef<Pinch | null>(null)
  const nextKey = useRef(1)

  const selected = stickers.find((s) => s.key === selectedKey)
  const scale = area.width && area.height ? Math.min(area.width / photo.width, area.height / photo.height) : 0
  const shareLabel = canShareFiles() ? '保存并分享' : '保存图片'

  useEffect(() => {
    stickersRef.current = stickers
  }, [stickers])

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  // Fit the photo into whatever space is left between header and tray.
  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      setArea({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const tr = transformerRef.current
    if (!tr) return
    const node = selectedKey ? nodes.current.get(selectedKey) : undefined
    tr.nodes(node ? [node] : [])
    tr.getLayer()?.batchDraw()
  }, [selectedKey, stickers])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  function register(key: string, node: Konva.Group | null) {
    if (node) nodes.current.set(key, node)
    else nodes.current.delete(key)
  }

  function remember() {
    setPast((p) => [...p, stickersRef.current].slice(-MAX_UNDO))
  }

  function update(key: string, patch: Partial<Sticker>) {
    setStickers((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)))
  }

  function undo() {
    if (!past.length) return
    setStickers(past[past.length - 1])
    setPast(past.slice(0, -1))
    setSelectedKey(null)
  }

  async function pick(character: Character, expression: Expression) {
    const img = await loadAvatar(expression.src)
    const ratio = img.naturalHeight / img.naturalWidth

    // Same person selected with a different expression: swap it in place.
    // Picking the very same face again adds another one instead.
    if (selected && selected.characterId === character.id && selected.src !== expression.src) {
      remember()
      update(selected.key, { src: expression.src, height: selected.width * ratio })
      return
    }

    remember()
    const width = photo.width * 0.2
    const nudge = (stickersRef.current.length % 5) * width * 0.25
    const key = `s${nextKey.current++}`
    setStickers((list) => [
      ...list,
      {
        key,
        kind: 'face',
        characterId: character.id,
        src: expression.src,
        x: photo.width / 2 + nudge,
        y: photo.height / 2 + nudge,
        width,
        height: width * ratio,
        rotation: 0,
      },
    ])
    setSelectedKey(key)
    if (!readJSON(HINT_KEY, false)) setShowHint(true)
  }

  /** Adds an accessory: worn at its usual spot if a face is selected, otherwise placed in the middle of the photo. */
  function addAccessory(acc: Accessory) {
    remember()
    const key = `s${nextKey.current++}`
    const face = selected?.kind === 'face' ? selected : undefined
    let sticker: Sticker

    if (face) {
      const place = placementFor(acc.id)
      const size = face.width * place.w
      // Offset from the face's centre, turned with the face.
      const dx = (place.x - 0.5) * face.width
      const dy = (place.y - 0.5) * face.height
      const rad = (face.rotation * Math.PI) / 180
      sticker = {
        key,
        kind: 'accessory',
        accessoryId: acc.id,
        src: acc.src,
        x: face.x + dx * Math.cos(rad) - dy * Math.sin(rad),
        y: face.y + dx * Math.sin(rad) + dy * Math.cos(rad),
        width: size,
        height: size,
        rotation: face.rotation,
      }
    } else {
      const size = photo.width * LOOSE_ACCESSORY_SCALE
      const nudge = (stickersRef.current.length % 5) * size * 0.25
      sticker = {
        key,
        kind: 'accessory',
        accessoryId: acc.id,
        src: acc.src,
        x: photo.width / 2 + nudge,
        y: photo.height / 2 + nudge,
        width: size,
        height: size,
        rotation: 0,
      }
    }

    setStickers((list) => [...list, sticker])
    setSelectedKey(key)
  }

  /** Changes the selected sticker's size, angle or direction. */
  function adjustSelected(change: (s: Sticker) => Partial<Sticker>) {
    if (!selected) return
    remember()
    update(selected.key, change(selected))
  }

  function removeSelected() {
    if (!selected) return
    remember()
    setStickers((list) => list.filter((s) => s.key !== selected.key))
    setSelectedKey(null)
  }

  function dismissHint() {
    setShowHint(false)
    writeJSON(HINT_KEY, true)
  }

  function handleBack() {
    if (stickers.length && !window.confirm('返回后，这张照片上的头像会被清掉。确定返回吗？')) return
    onBack()
  }

  function handleShare() {
    const stage = stageRef.current
    if (!stage || !scale) return
    // Hide the selection handles so they are not baked into the image.
    handlesLayerRef.current?.visible(false)
    const { file, canvas } = exportStage(stage, 1 / scale)
    handlesLayerRef.current?.visible(true)

    // Without the share sheet, show the image so it can be long-pressed into Photos.
    if (!canShareFiles()) {
      addRecent(canvas, file).then(onExported)
      setPreviewFile(file)
      return
    }

    shareFile(file)
      .then((result) => {
        if (result === 'cancelled') return
        addRecent(canvas, file).then(onExported)
        setToast('完成！可以去小红书发布啦')
      })
      .catch(() => setToast('没有分享成功，请再点一次'))
  }

  function isBackground(e: Konva.KonvaEventObject<Event>) {
    return e.target === e.target.getStage() || e.target.name() === 'photo'
  }

  function touchGeometry(touches: TouchList) {
    const dx = touches[1].clientX - touches[0].clientX
    const dy = touches[1].clientY - touches[0].clientY
    return { dist: Math.hypot(dx, dy), angle: (Math.atan2(dy, dx) * 180) / Math.PI }
  }

  function handleTouchStart(e: Konva.KonvaEventObject<TouchEvent>) {
    const touches = e.evt.touches
    if (touches.length === 2 && selected) {
      nodes.current.get(selected.key)?.stopDrag()
      remember()
      pinch.current = { ...touchGeometry(touches), start: selected }
    } else if (touches.length === 1 && isBackground(e)) {
      setSelectedKey(null)
    }
  }

  function handleTouchMove(e: Konva.KonvaEventObject<TouchEvent>) {
    const start = pinch.current
    if (!start || e.evt.touches.length < 2) return
    e.evt.preventDefault()
    const now = touchGeometry(e.evt.touches)
    const k = now.dist / start.dist
    update(start.start.key, {
      width: Math.max(8, start.start.width * k),
      height: Math.max(8, start.start.height * k),
      rotation: start.start.rotation + now.angle - start.angle,
    })
  }

  function handleTouchEnd(e: Konva.KonvaEventObject<TouchEvent>) {
    if (e.evt.touches.length < 2) pinch.current = null
  }

  return (
    <div className="flex h-dvh flex-col bg-cream pt-safe pb-safe">
      <header className="flex items-center justify-between gap-2 px-2">
        <button
          type="button"
          onClick={handleBack}
          className="min-h-11 rounded-full px-4 text-base font-medium text-ink"
        >
          <span aria-hidden="true">‹ </span>换一张
        </button>
        <h1 ref={headingRef} tabIndex={-1} className="text-lg font-bold text-ink outline-none">
          贴小脸
        </h1>
        <button
          type="button"
          onClick={undo}
          disabled={!past.length}
          aria-label="上一步"
          title="上一步"
          className="flex size-11 items-center justify-center rounded-full disabled:opacity-30"
        >
          <img src={undoIcon} alt="" className="size-6" />
        </button>
      </header>

      <div ref={areaRef} className="relative flex min-h-0 flex-1 items-center justify-center p-4">
        {scale > 0 && (
          <div className="overflow-hidden rounded-2xl" style={{ touchAction: 'none' }}>
            <Stage
              ref={stageRef}
              width={photo.width * scale}
              height={photo.height * scale}
              scaleX={scale}
              scaleY={scale}
              onMouseDown={(e) => isBackground(e) && setSelectedKey(null)}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              <Layer>
                <KonvaImage name="photo" image={photo.canvas} width={photo.width} height={photo.height} />
                {stickers.map((s) => (
                  <StickerNode
                    key={s.key}
                    sticker={s}
                    register={register}
                    onSelect={() => setSelectedKey(s.key)}
                    onChangeStart={() => {
                      setSelectedKey(s.key)
                      remember()
                    }}
                    onChange={(patch) => update(s.key, patch)}
                  />
                ))}
              </Layer>
              <Layer ref={handlesLayerRef}>
                <Transformer
                  ref={transformerRef}
                  keepRatio
                  enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
                  anchorSize={22}
                  anchorCornerRadius={11}
                  anchorStroke="#214238"
                  anchorFill="#ffffff"
                  borderStroke="#214238"
                  borderStrokeWidth={2}
                  rotateAnchorOffset={36}
                  rotationSnaps={[0, 90, 180, 270]}
                  flipEnabled={false}
                />
              </Layer>
            </Stage>
          </div>
        )}

        {showHint && (
          <div className="absolute inset-x-6 top-6 flex items-start gap-3 rounded-2xl bg-ink p-4 text-white">
            <p className="flex-1 text-base leading-relaxed">
              拖动头像可以移动。拖四个角，或者用两根手指，可以放大缩小和旋转。
            </p>
            <button
              type="button"
              onClick={dismissHint}
              className="min-h-11 shrink-0 rounded-full bg-white px-4 text-base font-medium text-ink"
            >
              知道了
            </button>
          </div>
        )}
      </div>

      <div className="flex min-h-14 flex-wrap items-center justify-center gap-2 px-4 py-1">
        {selected ? (
          <>
            {selected.kind === 'accessory' && (
              <>
                <ActionButton onClick={() => adjustSelected((s) => ({ width: Math.max(8, s.width * 1.15), height: Math.max(8, s.height * 1.15) }))}>
                  变大
                </ActionButton>
                <ActionButton onClick={() => adjustSelected((s) => ({ width: Math.max(8, s.width / 1.15), height: Math.max(8, s.height / 1.15) }))}>
                  变小
                </ActionButton>
                <ActionButton onClick={() => adjustSelected((s) => ({ rotation: s.rotation - 15 }))}>左转</ActionButton>
                <ActionButton onClick={() => adjustSelected((s) => ({ rotation: s.rotation + 15 }))}>右转</ActionButton>
                <ActionButton onClick={() => adjustSelected((s) => ({ flipX: !s.flipX }))}>左右翻转</ActionButton>
              </>
            )}
            <button
              type="button"
              onClick={removeSelected}
              className="min-h-11 rounded-full border-2 border-brick px-5 text-base font-medium text-brick"
            >
              移除选中的{selected.kind === 'face' ? '头像' : '饰品'}
            </button>
          </>
        ) : (
          <p className="text-base text-ink-soft">
            {stickers.length ? '点一下头像或饰品可以调整' : '点下面的头像或饰品，贴到照片上'}
          </p>
        )}
      </div>

      {accessories.length > 0 && (
        <div className="pb-2 pt-2">
          <AccessoryTray accessories={accessories} onPick={addAccessory} />
        </div>
      )}

      <AvatarTray characters={characters} onPick={pick} />

      <div className="px-4 pt-3">
        <button
          type="button"
          onClick={handleShare}
          disabled={!stickers.length}
          className="min-h-14 w-full rounded-full bg-forest text-lg font-bold text-white disabled:bg-line disabled:text-ink-soft"
        >
          {shareLabel}
        </button>
      </div>

      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-32 flex justify-center px-4">
        {toast && <p className="rounded-full bg-ink px-5 py-3 text-base text-white">{toast}</p>}
      </div>

      {previewFile && <SavePreview file={previewFile} onClose={closePreview} />}
    </div>
  )
}

function ActionButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 rounded-full border-2 border-forest px-4 text-base font-medium text-forest"
    >
      {children}
    </button>
  )
}
