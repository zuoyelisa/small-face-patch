import { useEffect, useState } from 'react'
import type Konva from 'konva'
import { Group, Image as KonvaImage } from 'react-konva'
import type { Sticker } from '../types'
import { loadAvatar } from '../lib/image'

type Props = {
  sticker: Sticker
  register: (key: string, node: Konva.Group | null) => void
  onSelect: () => void
  onChangeStart: () => void
  onChange: (patch: Partial<Sticker>) => void
}

/** A face or accessory on the photo. Moved, resized and turned as one group. */
export default function StickerNode({ sticker, register, onSelect, onChangeStart, onChange }: Props) {
  // Keeps the src it was loaded for, so a stale picture is never drawn after the sticker changes.
  const [loaded, setLoaded] = useState<{ src: string; img: HTMLImageElement }>()

  useEffect(() => {
    let alive = true
    loadAvatar(sticker.src).then((img) => alive && setLoaded({ src: sticker.src, img }))
    return () => {
      alive = false
    }
  }, [sticker.src])

  const image = loaded?.src === sticker.src ? loaded.img : undefined
  const { width, height, flipX } = sticker

  return (
    <Group
      ref={(node) => register(sticker.key, node)}
      x={sticker.x}
      y={sticker.y}
      width={width}
      height={height}
      offsetX={width / 2}
      offsetY={height / 2}
      rotation={sticker.rotation}
      draggable
      onMouseDown={onSelect}
      onTouchStart={onSelect}
      onDragStart={onChangeStart}
      onDragEnd={(e) => onChange({ x: e.target.x(), y: e.target.y() })}
      onTransformStart={onChangeStart}
      onTransformEnd={(e) => {
        // The Transformer resizes by scaling; fold that back into width/height.
        const node = e.target
        const nextWidth = Math.max(8, node.width() * node.scaleX())
        const nextHeight = Math.max(8, node.height() * node.scaleY())
        node.scale({ x: 1, y: 1 })
        onChange({ x: node.x(), y: node.y(), width: nextWidth, height: nextHeight, rotation: node.rotation() })
      }}
    >
      {/* Mirroring: scale -1 flips about the left edge, so move the image right by its own width. */}
      <KonvaImage
        image={image}
        width={width}
        height={height}
        x={flipX ? width : 0}
        scaleX={flipX ? -1 : 1}
      />
    </Group>
  )
}
