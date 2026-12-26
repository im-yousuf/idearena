/**
 * Student preferences (PRD §5 Settings): sound, reduced motion, text size,
 * light/dark theme, language and Yuta outfit. Stored server-side for signed-in
 * users and mirrored into localStorage so guests keep their choices too.
 */

export type Theme = 'light' | 'dark'
export type TextSize = 'normal' | 'large' | 'xlarge'
export type AvatarChoice = { animal: number; accessory: number }

export type Settings = {
  theme: Theme
  textSize: TextSize
  reducedMotion: boolean
  sound: boolean
  language: 'en'
  outfit: string
  avatar: AvatarChoice
}

export const SETTINGS_KEY = 'idearena:settings'

export const DEFAULT_AVATAR: AvatarChoice = { animal: 2, accessory: 0 }

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  textSize: 'normal',
  reducedMotion: false,
  sound: true,
  language: 'en',
  outfit: 'classic',
  avatar: DEFAULT_AVATAR,
}

const THEMES: Theme[] = ['light', 'dark']
const TEXT_SIZES: TextSize[] = ['normal', 'large', 'xlarge']

function normalizeAvatar(raw: unknown): AvatarChoice {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<AvatarChoice>
  const animal = Number(src.animal)
  const accessory = Number(src.accessory)
  return {
    animal: Number.isInteger(animal) && animal >= 0 && animal <= 18 ? animal : DEFAULT_AVATAR.animal,
    accessory: Number.isInteger(accessory) && accessory >= -1 && accessory <= 14 ? accessory : DEFAULT_AVATAR.accessory,
  }
}

export function normalizeSettings(raw: unknown): Settings {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<Settings>
  return {
    theme: THEMES.includes(src.theme as Theme) ? (src.theme as Theme) : DEFAULT_SETTINGS.theme,
    textSize: TEXT_SIZES.includes(src.textSize as TextSize) ? (src.textSize as TextSize) : DEFAULT_SETTINGS.textSize,
    reducedMotion: typeof src.reducedMotion === 'boolean' ? src.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
    sound: typeof src.sound === 'boolean' ? src.sound : DEFAULT_SETTINGS.sound,
    language: 'en',
    outfit: typeof src.outfit === 'string' && src.outfit ? src.outfit : DEFAULT_SETTINGS.outfit,
    avatar: normalizeAvatar(src.avatar),
  }
}

export function readLocalSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return normalizeSettings(raw ? JSON.parse(raw) : null)
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

/** Applies settings to the document root so every screen responds immediately. */
export function applySettings(settings: Settings): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('dark', settings.theme === 'dark')
  root.dataset.theme = settings.theme
  root.dataset.textSize = settings.textSize
  root.classList.toggle('reduce-motion', settings.reducedMotion)
  root.dataset.outfit = settings.outfit
  root.style.colorScheme = settings.theme
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // Private mode or full storage: preferences still apply for this visit.
  }
}
