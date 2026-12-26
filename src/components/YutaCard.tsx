import type { CSSProperties, ReactNode } from 'react'
import { outfitById } from '../../shared/rewards.js'
import { useSettings } from '../context/SettingsContext'
import { Icon } from './Icon'

type Mood = 'waving' | 'teaching' | 'thinking' | 'celebrating' | 'curious'

const moodSrc: Record<Mood, string> = {
  waving: '/assets/yuta_waving.jpg',
  teaching: '/assets/yuta_teaching.jpg',
  thinking: '/assets/yuta_thinking.jpg',
  celebrating: '/assets/yuta_celebrating.jpg',
  curious: '/assets/yuta_curious.jpg',
}

type YutaCardProps = {
  mood?: Mood
  title?: string
  message: ReactNode
  className?: string
}

/** Outfit preview helper: shows what a specific outfit looks like on Yuta. */
export function yutaOutfitStyle(outfitId: string): CSSProperties {
  const outfit = outfitById(outfitId)
  return outfit.tint ? { filter: outfit.tint } : {}
}

export function YutaAvatar({
  mood = 'waving',
  className = 'w-16 h-16',
  outfit: outfitProp,
}: {
  mood?: Mood
  className?: string
  /** Override the selected outfit (used by outfit previews in Profile and Settings). */
  outfit?: string
}) {
  const { settings } = useSettings()
  const outfitId = outfitProp || settings.outfit
  return (
    <img
      src={moodSrc[mood]}
      alt={`Yuta, the IDEArena robot tutor${outfitProp ? ` wearing the ${outfitById(outfitId).name} outfit` : ''}`}
      className={`${className} rounded-lg border-2 border-ink object-cover`}
      style={yutaOutfitStyle(outfitId)}
    />
  )
}

export function YutaCard({ mood = 'waving', title = 'Yuta', message, className = '' }: YutaCardProps) {
  return (
    <div className={`rounded-xl bg-violet-soft border-2 border-ink p-gutter-md flex items-start gap-gutter-md ${className}`}>
      <YutaAvatar mood={mood} className="w-16 h-16 shrink-0" />
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5">
          <Icon name="smart_toy" className="text-title-md text-violet-deep" filled />
          <span className="font-display text-headline-sm text-ink">{title}</span>
        </div>
        <p className="font-body text-body-md text-ink">{message}</p>
      </div>
    </div>
  )
}
