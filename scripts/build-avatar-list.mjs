// Scans public/avatars/ and writes public/avatars/avatars.json.
// Each character is a folder; the number at the start of the folder name sets
// its place in the tray (e.g. "1-into"). name.txt holds the label shown in the
// app. Every .svg or .png in the folder is one expression; "default" comes first.
import { readdirSync, readFileSync, existsSync, writeFileSync, statSync } from 'node:fs'
import { join, extname, basename } from 'node:path'

const root = join(import.meta.dirname, '..', 'public', 'avatars')
const imageTypes = ['.svg', '.png']

const characters = readdirSync(root)
  .filter((dir) => statSync(join(root, dir)).isDirectory())
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .map((dir) => {
    const nameFile = join(root, dir, 'name.txt')
    const name = existsSync(nameFile)
      ? readFileSync(nameFile, 'utf8').trim()
      : dir.replace(/^\d+-/, '')
    const expressions = readdirSync(join(root, dir))
      .filter((file) => imageTypes.includes(extname(file).toLowerCase()))
      .sort((a, b) => {
        const rank = (f) => (basename(f, extname(f)) === 'default' ? 0 : 1)
        return rank(a) - rank(b) || a.localeCompare(b, undefined, { numeric: true })
      })
      .map((file) => ({
        id: basename(file, extname(file)),
        src: `avatars/${dir}/${file}`,
      }))
    return { id: dir, name, expressions }
  })
  .filter((c) => c.expressions.length > 0)

writeFileSync(join(root, 'avatars.json'), JSON.stringify(characters, null, 2) + '\n')
console.log(`avatars.json: ${characters.map((c) => `${c.name} (${c.expressions.length})`).join(', ')}`)
