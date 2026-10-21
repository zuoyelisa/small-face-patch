import { useState } from 'react'
import type { Character, Expression } from '../types'

const PASTELS = ['bg-butter', 'bg-sky', 'bg-peach']

type Props = {
  characters: Character[]
  onPick: (character: Character, expression: Expression) => void
}

export default function AvatarTray({ characters, onPick }: Props) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = characters.find((c) => c.id === openId)

  return (
    <section aria-label="头像" className="mx-4 rounded-3xl border border-line bg-white p-2">
      <div className="flex gap-1 overflow-x-auto">
        {open ? (
          <>
            <button
              type="button"
              onClick={() => setOpenId(null)}
              className="flex min-h-11 shrink-0 flex-col items-center justify-center rounded-2xl px-3 text-sm font-medium text-ink"
            >
              <span aria-hidden="true" className="text-xl leading-none">‹</span>
              全部
            </button>
            {open.expressions.map((expr, i) => (
              <TrayButton
                key={expr.id}
                src={expr.src}
                label={expr.id === 'default' ? '默认' : expr.id}
                accessibleLabel={`${open.name}，${expr.id === 'default' ? '默认' : expr.id}`}
                pastel={PASTELS[i % PASTELS.length]}
                onClick={() => onPick(open, expr)}
              />
            ))}
          </>
        ) : (
          characters.map((c, i) => (
            <TrayButton
              key={c.id}
              src={c.expressions[0].src}
              label={c.name}
              note={c.expressions.length > 1 ? `${c.expressions.length} 个表情` : undefined}
              pastel={PASTELS[i % PASTELS.length]}
              onClick={() =>
                c.expressions.length > 1 ? setOpenId(c.id) : onPick(c, c.expressions[0])
              }
            />
          ))
        )}
      </div>
    </section>
  )
}

type TrayButtonProps = {
  src: string
  label: string
  accessibleLabel?: string
  note?: string
  pastel: string
  onClick: () => void
}

function TrayButton({ src, label, accessibleLabel, note, pastel, onClick }: TrayButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={accessibleLabel ?? (note ? `${label}，${note}` : label)}
      className="flex w-20 shrink-0 flex-col items-center gap-1 rounded-2xl py-2 active:bg-cream"
    >
      <span className={`flex size-14 items-center justify-center rounded-full ${pastel}`}>
        <img src={src} alt="" className="size-11 object-contain" draggable={false} />
      </span>
      <span className="max-w-full truncate px-1 text-sm font-medium text-ink">{label}</span>
      {note && <span className="text-xs text-ink-soft">{note}</span>}
    </button>
  )
}
