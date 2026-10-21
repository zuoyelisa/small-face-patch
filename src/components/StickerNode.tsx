import { useEffect, useState } from 'react'
import type Konva from 'konva'
import { Image as KonvaImage } from 'react-konva'
import type { Sticker } from '../types'
import { loadAvatar } from '../lib/image'

type Props = {
  sticker: Sticker
  register: (key: string, node: Konva.Image | null) => void
  onSelect: () => void
  onChangeStart: () => void
  onChange: (patch: Partial<Sticker>) => void
}

export default function StickerNode({ sticker, register, onSelect, onChangeStart, onChange }: Props) {
  const [image, setImage] = useState<HTMLImageElement>()

  useEffect(() => {
    let alive = true
    loadAvatar(sticker.src).then((img) => alive && setImage(img))
    return () => {
      alive = false
    }
  }, [sticker.src])

  return (
    <KonvaImage
      ref={(node) => register(sticker.key, node)}
      image={image}
      x={sticker.x}
      y={sticker.y}
      width={sticker.width}
      height={sticker.height}
      offsetX={sticker.width / 2}
      offsetY={sticker.height / 2}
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
        const width = Math.max(8, node.width() * node.scaleX())
        const height = Math.max(8, node.height() * node.scaleY())
        node.scale({ x: 1, y: 1 })
        onChange({ x: node.x(), y: node.y(), width, height, rotation: node.rotation() })
      }}
    />
  )
}
