import { useEffect, useMemo, useState } from 'react'
import { Icon } from './Icon'
import {
  AVATAR_ACCESSORY_LABELS,
  AVATAR_ACCESSORIES_COUNT,
  AVATAR_ANIMAL_LABELS,
  AVATAR_ANIMALS_COUNT,
  accessorySvgMarkup,
  avatarBadgeMarkup,
  DEFAULT_AVATAR,
  type AvatarChoice,
} from '../lib/avatars'

type Props = {
  value: AvatarChoice
  onChange: (next: AvatarChoice) => void
  onSave?: (next: AvatarChoice) => Promise<void> | void
  saving?: boolean
  title?: string
}

const BADGE_THEMES = [
  'linear-gradient(145deg, #EFE9FF 0%, #C5B2FF 100%)',
  'linear-gradient(145deg, #DCFFF2 0%, #7DEACA 100%)',
  'linear-gradient(145deg, #FFF5CC 0%, #FFD666 100%)',
  'linear-gradient(145deg, #FFE2E0 0%, #FF9E9E 100%)',
  'linear-gradient(145deg, #E0F2FF 0%, #8ECAFF 100%)',
]

export function AvatarBadge({
  animal,
  accessory = -1,
  size = 96,
  className = '',
  animate = false,
  ring = true,
}: {
  animal: number
  accessory?: number
  size?: number
  className?: string
  animate?: boolean
  ring?: boolean
}) {
  const markup = useMemo(() => avatarBadgeMarkup(animal, accessory), [animal, accessory])
  const bg = BADGE_THEMES[((animal % BADGE_THEMES.length) + BADGE_THEMES.length) % BADGE_THEMES.length]
  return (
    <div
      className={`avatar-badge relative shrink-0 rounded-full ${ring ? 'border-2 border-cream-border shadow-soft' : ''} ${animate ? 'avatar-float' : ''} ${className}`}
      style={{ width: size, height: size, background: bg }}
      aria-hidden="true"
    >
      <div className="absolute inset-[10%] rounded-full bg-white/25 blur-[1px]" />
      <div
        className="absolute inset-0 flex items-center justify-center p-[10%]"
        dangerouslySetInnerHTML={{ __html: markup }}
      />
      <div className="absolute left-[18%] top-[12%] h-[18%] w-[28%] rounded-full bg-white/45 rotate-[-18deg]" />
    </div>
  )
}

export function AvatarPicker({
  value,
  onChange,
  onSave,
  saving = false,
  title = 'Pick your avatar',
}: Props) {
  const [draft, setDraft] = useState<AvatarChoice>(value ?? DEFAULT_AVATAR)
  const [pop, setPop] = useState(0)

  useEffect(() => {
    setDraft(value ?? DEFAULT_AVATAR)
  }, [value.animal, value.accessory])

  function update(next: AvatarChoice) {
    setDraft(next)
    onChange(next)
    setPop((n) => n + 1)
  }

  function surprise() {
    update({
      animal: Math.floor(Math.random() * AVATAR_ANIMALS_COUNT),
      accessory: Math.floor(Math.random() * AVATAR_ACCESSORIES_COUNT),
    })
  }

  const animalName = AVATAR_ANIMAL_LABELS[draft.animal] ?? 'Avatar'
  const accName = draft.accessory >= 0 ? (AVATAR_ACCESSORY_LABELS[draft.accessory] ?? 'Accessory') : 'No accessory'

  return (
    <div className="rounded-xl bg-white border-2 border-cream-border shadow-soft p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-start justify-between gap-gutter-sm flex-wrap">
        <div>
          <p className="font-label text-label-sm uppercase tracking-[0.08em] text-violet-deep">Your avatar</p>
          <h2 className="font-display text-headline-sm text-ink mt-1">{title}</h2>
          <p className="font-body text-body-md text-ink-muted mt-1">
            Choose a buddy and an accessory. It shows on your profile and around IDEArena.
          </p>
        </div>
        <button
          type="button"
          onClick={surprise}
          className="btn-secondary !bg-yellow !text-on-yellow !border-yellow-deep"
        >
          <Icon name="casino" className="text-label-md" filled />
          Surprise me
        </button>
      </div>

      <div className="rounded-lg bg-cream border-2 border-cream-border p-gutter-md flex items-center gap-gutter-md">
        <div className={`relative ${pop ? 'avatar-pop' : ''}`} key={pop}>
          <AvatarBadge animal={draft.animal} accessory={draft.accessory} size={112} animate />
          <span className="avatar-sparkle absolute -top-1 -right-1 text-yellow-deep" aria-hidden="true">
            <Icon name="auto_awesome" className="text-[22px]" filled />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-label text-label-sm text-ink-muted">Looking good!</p>
          <p className="font-display text-headline-md text-ink leading-tight truncate">{animalName}</p>
          <p className="font-body text-body-md text-ink-muted mt-1">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="styler" className="text-label-md text-violet-deep" />
              {accName}
            </span>
          </p>
          {onSave && (
            <button
              type="button"
              onClick={() => void onSave(draft)}
              disabled={saving}
              className="btn-primary mt-3 !py-2.5"
            >
              <Icon name={saving ? 'progress_activity' : 'check_circle'} className={`text-label-md ${saving ? 'animate-spin' : ''}`} />
              {saving ? 'Saving avatar...' : 'Save avatar'}
            </button>
          )}
        </div>
      </div>

      <section aria-label="Animal avatars" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-label-md text-ink">Pick your buddy</span>
          <span className="font-label text-label-sm text-violet-deep tabular-nums">{AVATAR_ANIMALS_COUNT}</span>
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2">
          {Array.from({ length: AVATAR_ANIMALS_COUNT }, (_, idx) => {
            const active = idx === draft.animal
            return (
              <button
                key={idx}
                type="button"
                aria-label={`${AVATAR_ANIMAL_LABELS[idx]} avatar`}
                aria-pressed={active}
                onClick={() => update({ ...draft, animal: idx })}
                className={`avatar-choice aspect-square p-1 rounded-md border-2 transition-transform duration-state-change ease-state-change active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet ${
                  active
                    ? 'bg-violet-soft border-violet border-b-4 scale-[1.03]'
                    : 'bg-cream border-cream-border hover:bg-white hover:border-violet/40 hover:-translate-y-0.5'
                }`}
              >
                <AvatarBadge animal={idx} accessory={-1} size={undefined as unknown as number} className="!w-full !h-full !border-0 !shadow-none !bg-transparent !rounded-md" ring={false} />
              </button>
            )
          })}
        </div>
      </section>

      <section aria-label="Accessories" className="flex flex-col gap-2 pt-2 border-t border-cream-border">
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-label-md text-ink">Accessories</span>
          <button
            type="button"
            onClick={() => update({ ...draft, accessory: -1 })}
            className="font-label text-label-sm text-violet-deep hover:underline underline-offset-2"
          >
            None
          </button>
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 gap-2">
          {Array.from({ length: AVATAR_ACCESSORIES_COUNT }, (_, idx) => {
            const active = idx === draft.accessory
            const viewBox =
              idx === 4 || idx === 5 ? '18 28 64 42'
              : idx === 6 ? '8 12 84 60'
              : idx === 8 ? '18 58 64 38'
              : idx === 9 ? '58 46 38 40'
              : idx === 7 || idx === 11 ? '48 8 44 40'
              : '15 0 70 46'
            return (
              <button
                key={idx}
                type="button"
                aria-label={`${AVATAR_ACCESSORY_LABELS[idx]} accessory${active ? ' (selected)' : ''}`}
                aria-pressed={active}
                onClick={() => update({ ...draft, accessory: active ? -1 : idx })}
                className={`avatar-choice aspect-square p-1.5 rounded-md border-2 flex items-center justify-center transition-transform duration-state-change ease-state-change active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet ${
                  active
                    ? 'bg-violet-soft border-violet border-b-4 scale-[1.03]'
                    : 'bg-cream border-cream-border hover:bg-white hover:border-violet/40 hover:-translate-y-0.5'
                }`}
              >
                <svg
                  viewBox={viewBox}
                  className="w-full h-full"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{ __html: accessorySvgMarkup(idx) }}
                />
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
