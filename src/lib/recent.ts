// Keeps the last 5 exported images (faces already covered) so they can be
// opened and saved again. Original photos are never stored.
// Full-size JPEGs are too big for localStorage, so this uses IndexedDB.

export type RecentItem = { id: string; name: string; thumb: string; blob: Blob }

const DB_NAME = 'facemask'
const STORE = 'recent'
const LIST_KEY = 'list'
const MAX = 5
const THUMB_EDGE = 240

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function readList(): Promise<RecentItem[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(LIST_KEY)
    req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : [])
    req.onerror = () => reject(req.error)
  })
}

async function writeList(list: RecentItem[]) {
  const db = await openDb()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(list, LIST_KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

// Storage can be unavailable (private mode, blocked site data); the app still works without it.
export async function getRecent(): Promise<RecentItem[]> {
  try {
    return await readList()
  } catch {
    return []
  }
}

export async function addRecent(source: HTMLCanvasElement, file: File): Promise<RecentItem[]> {
  const k = THUMB_EDGE / Math.max(source.width, source.height)
  const thumb = document.createElement('canvas')
  thumb.width = Math.round(source.width * k)
  thumb.height = Math.round(source.height * k)
  thumb.getContext('2d')?.drawImage(source, 0, 0, thumb.width, thumb.height)

  const item: RecentItem = {
    id: `${Date.now()}`,
    name: file.name,
    thumb: thumb.toDataURL('image/jpeg', 0.7),
    blob: file,
  }
  const list = [item, ...(await getRecent())].slice(0, MAX)
  try {
    await writeList(list)
  } catch {
    // Not saved; still show it for this session.
  }
  return list
}

export async function clearRecent() {
  try {
    await writeList([])
  } catch {
    // Nothing stored to clear.
  }
}

// Earlier versions kept small thumbnails in localStorage; they can't be re-saved, so drop them.
try {
  localStorage.removeItem('facemask.recent')
} catch {
  // Storage blocked; nothing to remove.
}
