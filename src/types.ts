export type Expression = { id: string; src: string }

export type Character = { id: string; name: string; expressions: Expression[] }

/** A photo already shrunk and rotated upright, ready to edit. */
export type Photo = { canvas: HTMLCanvasElement; width: number; height: number }

export type Accessory = { id: string; name: string; src: string }

/**
 * Something placed on the photo: a face or an accessory. Both are moved, resized and turned the same way.
 * x/y is the centre, in photo pixels.
 */
export type Sticker = {
  key: string
  kind: 'face' | 'accessory'
  /** Set for faces. */
  characterId?: string
  /** Set for accessories. */
  accessoryId?: string
  src: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  /** Accessories only: mirrored left to right. */
  flipX?: boolean
}
