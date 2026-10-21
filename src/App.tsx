import { useEffect, useState } from 'react'
import type { Character, Photo } from './types'
import { loadPhoto } from './lib/image'
import { clearRecent, getRecent, type RecentItem } from './lib/recent'
import Home from './components/Home'
import Editor from './components/Editor'

export default function App() {
  const [characters, setCharacters] = useState<Character[]>([])
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [recent, setRecent] = useState<RecentItem[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getRecent().then(setRecent)
  }, [])

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}avatars/avatars.json`)
      .then((r) => r.json())
      .then(setCharacters)
      .catch(() => setError('头像加载失败，请刷新页面再试。'))
  }, [])

  async function openPhoto(file: File) {
    setBusy(true)
    setError('')
    try {
      setPhoto(await loadPhoto(file))
    } catch {
      setError('这张照片打不开。请换一张 JPG、PNG 或手机相册里的照片。')
    } finally {
      setBusy(false)
    }
  }

  if (photo) {
    return (
      <Editor
        photo={photo}
        characters={characters}
        onBack={() => setPhoto(null)}
        onExported={setRecent}
      />
    )
  }

  return (
    <Home
      characters={characters}
      recent={recent}
      error={error}
      busy={busy}
      onPickFile={openPhoto}
      onClearRecent={() => {
        void clearRecent()
        setRecent([])
      }}
    />
  )
}
