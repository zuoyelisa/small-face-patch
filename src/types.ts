export type Expression = { id: string; src: string }

export type Character = { id: string; name: string; expressions: Expression[] }

/** A photo already shrunk and rotated upright, ready to edit. */
export type Photo = { canvas: HTMLCanvasElement; width: number; height: number }

/** A face sticker on the photo. x/y is its centre, in photo pixels. */
export type Sticker = {
  key: string
  characterId: string
  src: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
}
