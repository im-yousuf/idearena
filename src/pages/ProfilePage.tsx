import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { masteryBand } from '../../shared/rewards.js'
import { AvatarBadge, AvatarPicker } from '../components/AvatarPicker'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { YutaAvatar } from '../components/YutaCard'
import { useSettings } from '../context/SettingsContext'
import { DEFAULT_AVATAR, type AvatarChoice } from '../lib/avatars'
import { formatDate, formatDateTime, pct, timeAgo } from '../lib/format'

type Badge = {
  id: string
  name: string
  description: string
  hint: string
  icon: string
  tone: string
  earned: boolean
  earnedAt: string | null
}

type MasteryRow = {
  lessonNumber: number
  title: string
  world: string
  stepsDone: number
  stepsTotal: number
  completed: boolean
  attempts: number
  mastery: number
}

type GameRow = {
  game: string
  label: string
  concept: string
  icon: string
  levelsCleared: number
  stars: number
  maxStars: number
  mastery: number
}

type HistoryItem = {
  kind: string
  icon: string
  tone: string
  title: string
  detail: string
  at: string | number
}

type Profile = {
  user: { id: number; displayName: string; username?: string; role: string; xp: number; streak: number; level: number }
  level: { level: number; title: string; into: number; span: number; pct: number; nextLevel: number; xpToNext: number }
  badges: Badge[]
  stats: {
    lessonsCompleted: number
    lessonsAvailable: number
    stepsDone: number
    stepsTotal: number
    hintsUsed: number
    attempts: number
    gamesCleared: number
    gameStars: number
    battlesPlayed: number
    badgesEarned: number
    streak: number
  }
  mastery: MasteryRow[]
  games: GameRow[]
  history: HistoryItem[]
  outfits: Array<{ id: string; name: string; description: string; accessory: string; minLevel: number; unlocked: boolean }>
}

const TONE_PANEL: Record<string, string> = {
  violet: 'bg-violet-soft border-violet text-on-violet-soft',
  mint: 'bg-mint-soft border-mint text-on-mint-soft',
  yellow: 'bg-yellow-soft border-yellow text-on-yellow-soft',
  coral: 'bg-coral-soft border-coral text-on-coral-soft',
}
const TONE_ICON: Record<string, string> = {
  violet: 'text-violet-deep',
  mint: 'text-mint-deep',
  yellow: 'text-yellow-deep',
  coral: 'text-coral-deep',
}
const TONE_BAR: Record<string, string> = {
  violet: 'bg-violet',
  mint: 'bg-mint',
  yellow: 'bg-yellow',
  coral: 'bg-coral',
  neutral: 'bg-cream-border',
}

export function ProfilePage() {
  const { settings, reload: reloadSettings } = useSettings()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [error, setError] = useState('')
  const [avatarDraft, setAvatarDraft] = useState<AvatarChoice>(DEFAULT_AVATAR)
  const [avatarSaving, setAvatarSaving] = useState(false)
  const [avatarMsg, setAvatarMsg] = useState('')

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/me/profile', { credentials: 'include' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Could not load your profile.')
        return
      }
      setError('')
      setProfile(data)
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
    }
  }, [])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    const a = (settings as { avatar?: AvatarChoice }).avatar
    if (a && typeof a.animal === 'number') setAvatarDraft({ animal: a.animal, accessory: a.accessory ?? -1 })
  }, [settings])

  async function saveAvatar(next: AvatarChoice) {
    setAvatarSaving(true)
    setAvatarMsg('')
    try {
      const res = await fetch('/api/me/settings', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar: next }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setAvatarMsg(data.error || 'Could not save your avatar.')
        return
      }
      setAvatarMsg('Avatar saved! Looking sharp.')
      await reloadSettings()
    } catch {
      setAvatarMsg('Could not reach the server. Check your connection and try again.')
    } finally {
      setAvatarSaving(false)
    }
  }

  if (!profile) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl">
        {error
          ? <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-md font-body text-body-md">{error}</div>
          : <p className="font-body text-body-lg text-ink-muted" role="status">Loading your profile…</p>}
      </main>
    )
  }

  const { level, stats, mastery, games, history, badges } = profile
  const equipped = profile.outfits.find((o) => o.id === settings.outfit) || profile.outfits[0]
  const earnedCount = badges.filter((b) => b.earned).length

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-section">
      {error && <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{error}</div>}

      {/* Identity + level */}
      <section className="rounded-xl bg-violet-soft border-2 border-ink p-gutter-lg flex flex-col lg:flex-row gap-gutter-lg items-start lg:items-center">
        <div className="flex items-center gap-gutter-md">
          <div className="relative">
            <AvatarBadge
              animal={avatarDraft.animal}
              accessory={avatarDraft.accessory}
              size={96}
              animate
              className="border-2 border-ink shadow-soft"
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className="pill bg-white text-ink border-2 border-ink self-start">
              <Icon name="military_tech" className="text-title-md text-violet-deep" filled /> Level {level.level} · {level.title}
            </span>
            <h1 className="font-display text-headline-lg text-ink">{profile.user.displayName}</h1>
            <p className="font-body text-body-md text-ink-muted">
              {profile.user.username ? `@${profile.user.username}` : 'Student account'} · {profile.user.xp.toLocaleString()} XP
            </p>
          </div>
        </div>
        <div className="flex-1 w-full flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow">
              <Icon name="bolt" className="text-title-md text-yellow-deep" filled /> <span className="tabular-nums">{profile.user.xp.toLocaleString()} XP</span>
            </span>
            <span className="pill bg-coral-soft text-on-coral-soft border-2 border-coral">
              <Icon name="local_fire_department" className="text-title-md text-coral-deep" filled /> <span className="tabular-nums">{profile.user.streak} Day Streak</span>
            </span>
            <span className="pill bg-light-surface-container-lowest text-ink border-2 border-ink">
              <Icon name="workspace_premium" className="text-title-md text-violet-deep" filled /> {earnedCount} / {badges.length} badges
            </span>
          </div>
          <div className="flex flex-col gap-1 max-w-xl">
            <div className="flex items-center justify-between font-label text-label-md text-ink">
              <span>Level {level.level} progress: {level.into} / {level.span} XP</span>
              <span className="tabular-nums">{level.xpToNext} XP to Level {level.nextLevel}</span>
            </div>
            <div className="h-3.5 rounded-full bg-light-surface-container-lowest border-2 border-ink overflow-hidden">
              <div className="h-full bg-violet rounded-full" style={{ width: `${level.pct}%` }} />
            </div>
            <p className="font-body text-body-sm text-ink-muted">Level up every 300 XP from lesson steps, game stars and live battles.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-gutter-sm">
          <Link to="/settings"><Button variant="white" icon="settings">Settings</Button></Link>
          <Link to="/notifications"><Button icon="notifications">Notifications</Button></Link>
        </div>
      </section>

      <AvatarPicker
        value={avatarDraft}
        onChange={setAvatarDraft}
        onSave={saveAvatar}
        saving={avatarSaving}
      />
      {avatarMsg && (
        <div
          role={avatarMsg.includes('saved') ? 'status' : 'alert'}
          className={`rounded-md border-2 p-gutter-sm font-body text-body-md ${avatarMsg.includes('saved') ? 'bg-mint-soft border-mint text-on-mint-soft' : 'bg-coral-soft border-coral text-on-coral-soft'}`}
        >
          {avatarMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
        <div className="lg:col-span-2 flex flex-col gap-gutter-lg">
          {/* Badges */}
          <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-headline-md text-ink">Badges</h2>
                <p className="font-body text-body-md text-ink-muted">Earned automatically as you practise — no purchases, ever.</p>
              </div>
              <span className="pill bg-cream-dim text-ink border-2 border-cream-border">{earnedCount} of {badges.length} earned</span>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {badges.map((badge) => (
                <li
                  key={badge.id}
                  className={`rounded-lg border-2 ${badge.earned ? TONE_PANEL[badge.tone] || TONE_PANEL.violet : 'bg-cream-dim border-cream-border text-ink-muted'} p-gutter-md flex items-start gap-gutter-sm`}
                >
                  <span className={`w-11 h-11 shrink-0 rounded-md border-2 flex items-center justify-center ${badge.earned ? 'bg-light-surface-container-lowest border-ink' : 'bg-cream border-cream-border'}`}>
                    <Icon
                      name={badge.earned ? badge.icon : 'lock'}
                      className={`text-title-lg ${badge.earned ? TONE_ICON[badge.tone] || 'text-violet-deep' : 'text-ink-subtle'}`}
                      filled={badge.earned}
                    />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <p className="font-label text-label-md text-ink">{badge.name}</p>
                    <p className="font-body text-body-sm text-ink-muted">{badge.earned ? badge.description : badge.hint}</p>
                    <p className={`font-label text-label-sm mt-1 ${badge.earned ? TONE_ICON[badge.tone] || 'text-violet-deep' : 'text-ink-subtle'}`}>
                      {badge.earned ? `Earned ${formatDate(badge.earnedAt)}` : 'Locked'}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Concept mastery */}
          <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <h2 className="font-display text-headline-md text-ink">Concept mastery</h2>
              <p className="font-body text-body-md text-ink-muted">Each bar shows your mastery from 0–100, with a plain-language band so colour is never the only clue.</p>
            </div>
            <div className="flex flex-col gap-gutter-md">
              {mastery.map((row) => {
                const band = masteryBand(row.mastery)
                return (
                  <div key={`lesson-${row.lessonNumber}`} className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-md bg-cream-dim border-2 border-cream-border flex items-center justify-center font-label text-label-sm text-ink-muted">{row.lessonNumber}</span>
                        <div>
                          <p className="font-label text-label-md text-ink">{row.title}</p>
                          <p className="font-body text-body-sm text-ink-muted">
                            {row.completed ? `Completed · ${row.stepsTotal}/${row.stepsTotal} steps` : `${row.stepsDone}/${row.stepsTotal} steps · ${row.attempts} attempt${row.attempts === 1 ? '' : 's'}`}
                          </p>
                        </div>
                      </div>
                      <span className={`pill border-2 ${TONE_PANEL[band.tone] || 'bg-cream-dim border-cream-border text-ink-muted'}`}>
                        <span className="tabular-nums">{row.mastery}%</span> · {band.label}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-cream border-2 border-cream-border overflow-hidden" role="presentation">
                      <div className={`h-full rounded-full ${TONE_BAR[band.tone] || TONE_BAR.neutral}`} style={{ width: pct(row.mastery) }} />
                    </div>
                  </div>
                )
              })}
              {games.map((g) => {
                const band = masteryBand(g.mastery)
                return (
                  <div key={`game-${g.game}`} className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-md bg-cream-dim border-2 border-cream-border flex items-center justify-center">
                          <Icon name={g.icon} className="text-title-md text-mint-deep" filled />
                        </span>
                        <div>
                          <p className="font-label text-label-md text-ink">{g.label} <span className="text-ink-muted font-body text-body-sm">· {g.concept}</span></p>
                          <p className="font-body text-body-sm text-ink-muted">{g.levelsCleared} levels cleared · {g.stars}/{g.maxStars} stars</p>
                        </div>
                      </div>
                      <span className={`pill border-2 ${TONE_PANEL[band.tone] || 'bg-cream-dim border-cream-border text-ink-muted'}`}>
                        <span className="tabular-nums">{g.mastery}%</span> · {band.label}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-cream border-2 border-cream-border overflow-hidden" role="presentation">
                      <div className={`h-full rounded-full ${TONE_BAR[band.tone] || TONE_BAR.neutral}`} style={{ width: pct(g.mastery) }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* History */}
          <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <h2 className="font-display text-headline-md text-ink">Activity history</h2>
              <p className="font-body text-body-md text-ink-muted">Your latest lesson attempts, game clears, battles and badges.</p>
            </div>
            {history.length ? (
              <ol className="flex flex-col divide-y-2 divide-cream-border">
                {history.map((item, index) => (
                  <li key={`${item.kind}-${item.at}-${index}`} className="py-3 first:pt-0 last:pb-0 flex items-start gap-gutter-sm">
                    <span className={`w-9 h-9 shrink-0 rounded-md border-2 flex items-center justify-center ${TONE_PANEL[item.tone] || TONE_PANEL.violet}`}>
                      <Icon name={item.icon} className={`text-title-md ${TONE_ICON[item.tone] || TONE_ICON.violet}`} filled />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-label text-label-md text-ink">{item.title}</p>
                      <p className="font-body text-body-sm text-ink-muted">{item.detail}</p>
                    </div>
                    <span className="font-label text-label-sm text-ink-subtle whitespace-nowrap" title={formatDateTime(item.at)}>{timeAgo(item.at)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="font-body text-body-md text-ink-muted">Nothing yet. Finish a lesson step or clear a game level and it will show up here.</p>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-gutter-lg">
          <section className="card-surface p-gutter-lg flex flex-col items-center text-center gap-gutter-sm">
            <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet self-center">
              <Icon name="auto_awesome" className="text-title-md" filled /> Your Yuta
            </span>
            <YutaAvatar mood="celebrating" className="w-28 h-28" />
            <h2 className="font-display text-headline-sm text-ink">{equipped ? equipped.name : 'Classic Yuta'}</h2>
            <p className="font-body text-body-md text-ink-muted">
              {equipped ? equipped.description : 'The original friendly robot coder.'}
            </p>
            <Link to="/settings" className="mt-1 w-full">
              <Button variant="white" icon="checkroom" className="w-full">Change outfit</Button>
            </Link>
            <p className="font-body text-body-sm text-ink-subtle">New outfits unlock as your level grows — never with money.</p>
          </section>

          <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
            <h2 className="font-display text-headline-sm text-ink">Your numbers</h2>
            <dl className="grid grid-cols-2 gap-gutter-sm">
              <Stat label="Lessons completed" value={`${stats.lessonsCompleted} / ${stats.lessonsAvailable}`} icon="menu_book" />
              <Stat label="Lesson steps passed" value={`${stats.stepsDone} / ${stats.stepsTotal}`} icon="checklist" />
              <Stat label="Games cleared" value={String(stats.gamesCleared)} icon="sports_esports" />
              <Stat label="Game stars" value={String(stats.gameStars)} icon="star" />
              <Stat label="Battles played" value={String(stats.battlesPlayed)} icon="swords" />
              <Stat label="Hints used" value={String(stats.hintsUsed)} icon="lightbulb" />
            </dl>
            <Link to="/help" className="font-label text-label-md text-violet-deep hover:underline self-start">Need help or want to report a problem?</Link>
          </section>
        </div>
      </div>
    </main>
  )
}

function Stat({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="rounded-md bg-cream border-2 border-cream-border px-gutter-sm py-2 flex flex-col gap-0.5">
      <dt className="font-label text-label-sm text-ink-muted inline-flex items-center gap-1">
        <Icon name={icon} className="text-title-md text-violet-deep" /> {label}
      </dt>
      <dd className="font-display text-headline-sm text-ink tabular-nums">{value}</dd>
    </div>
  )
}
