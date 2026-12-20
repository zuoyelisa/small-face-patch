/**
 * Where each accessory sits on a face. All values are fractions of the face sticker:
 * x and y are the accessory's centre (0 = left/top, 1 = right/bottom), w is its width.
 * Taken from the 爸爸头像 layout in Figma (node 9:83): each accessory's frame position
 * relative to its 56px face frame. Tune by eye on a real photo if needed.
 */
export type Placement = { x: number; y: number; w: number }

const PLACEMENT: Record<string, Placement> = {
  sunglasses: { x: 0.52, y: 0.57, w: 0.93 },
  beanie: { x: 0.54, y: 0.02, w: 0.86 },
  bowtie: { x: 0.54, y: 1.02, w: 0.79 },
  hairbow: { x: 0.96, y: 0.28, w: 0.95 },
  'hat-orange': { x: 0.5, y: 0.02, w: 1.14 },
  'hat-green': { x: 0.5, y: -0.02, w: 1.14 },
  'scarf-straight': { x: 0.52, y: 1.02, w: 1.14 },
  'scarf-drape': { x: 0.64, y: 1.13, w: 1.14 },
}

const FALLBACK: Placement = { x: 0.5, y: 0.5, w: 0.8 }

export function placementFor(id: string): Placement {
  return PLACEMENT[id] ?? FALLBACK
}
