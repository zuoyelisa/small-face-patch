import type { Accessory } from '../types'

const PASTELS = ['bg-butter', 'bg-sky', 'bg-peach']

type Props = {
  accessories: Accessory[]
  onPick: (accessory: Accessory) => void
}

/** Tapping an accessory adds it to the photo: on the selected face if there is one, otherwise in the middle. */
export default function AccessoryTray({ accessories, onPick }: Props) {
  return (
    <section aria-label="饰品" className="mx-4 rounded-3xl border border-line bg-white p-2">
      <div className="flex gap-1 overflow-x-auto">
        {accessories.map((a, i) => (
          <button
            key={a.id}
            type="button"
            aria-label={`加上${a.name}`}
            onClick={() => onPick(a)}
            className="flex w-20 shrink-0 flex-col items-center gap-1 rounded-2xl py-2 active:bg-cream"
          >
            <span className={`flex size-14 items-center justify-center rounded-full ${PASTELS[i % PASTELS.length]}`}>
              <img src={a.src} alt="" className="size-11 object-contain" draggable={false} />
            </span>
            <span aria-hidden="true" className="max-w-full truncate px-1 text-sm font-medium text-ink">
              {a.name}
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
