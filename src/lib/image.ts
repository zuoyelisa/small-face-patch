import type { Photo } from '../types'

// Keeps big iPhone photos within what Safari's canvas can handle.
const MAX_EDGE = 3000
// SVG avatars are redrawn at this size so they stay sharp when scaled up.
const AVATAR_EDGE = 600

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Could not load ${src}`))
    img.src = src
  })
}

/** Reads a picked file into an upright, size-limited canvas. The file itself is not kept. */
export async function loadPhoto(file: File): Promise<Photo> {
  const url = URL.createObjectURL(file)
  try {
    // Browsers apply the EXIF rotation when an <img> is drawn to a canvas.
    const img = await loadImage(url)
    const k = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * k)
    canvas.height = Math.round(img.naturalHeight * k)
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
    return { canvas, width: canvas.width, height: canvas.height }
  } finally {
    URL.revokeObjectURL(url)
  }
}

const avatarCache = new Map<string, Promise<HTMLImageElement>>()

export function loadAvatar(src: string): Promise<HTMLImageElement> {
  let pending = avatarCache.get(src)
  if (!pending) {
    pending = src.toLowerCase().endsWith('.svg') ? loadSharpSvg(src) : loadImage(src)
    avatarCache.set(src, pending)
  }
  return pending
}

async function loadSharpSvg(src: string): Promise<HTMLImageElement> {
  const text = await (await fetch(src)).text()
  const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement
  const box = svg.getAttribute('viewBox')?.split(/[\s,]+/).map(Number)
  const w = box?.[2] || parseFloat(svg.getAttribute('width') ?? '') || 100
  const h = box?.[3] || parseFloat(svg.getAttribute('height') ?? '') || 100
  const k = AVATAR_EDGE / Math.max(w, h)
  svg.setAttribute('width', String(w * k))
  svg.setAttribute('height', String(h * k))
  const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' })
  return loadImage(URL.createObjectURL(blob))
}
