import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { useAuth } from '../context/AuthContext'

type GameSummary = {
  id: string
  title: string
  concept: string
  difficulty: string
  icon: string
  tone: string
  route: string | null
  available: boolean
  levels: number
  unlocked: boolean
  completed: boolean
  completedLevels: number
  stars: number
  maxStars: number
  unlockLesson?: number
  unlockAfterLevels?: number
  unlockGame?: string
}

type HubResponse = {
  games: GameSummary[]
  comingSoon: Array<{ title: string; concept: string; icon: string; tone: string }>
  guest: boolean
}

const TONE_CLASSES: Record<string, string> = {
  violet: 'bg-violet-soft text-violet-deep border-violet',
  mint: 'bg-mint-soft text-mint-deep border-mint',
  yellow: 'bg-yellow-soft text-yellow-deep border-yellow',
  coral: 'bg-coral-soft text-coral-deep border-coral',
}

export function GamesHubPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState<HubResponse | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('All')

  useEffect(() => {
    void fetch('/api/games', { credentials: 'include' })
      .then((r) => r.json())
      .then((d: HubResponse) => setData(d))
      .catch(() => setError('Could not load games right now.'))
  }, [user?.id])

  const games = data?.games || []
  const totalStars = games.reduce((sum, g) => sum + g.stars, 0)
  const filters = ['All', ...Array.from(new Set(games.map((g) => g.concept).concat(data?.comingSoon.map((g) => g.concept) || [])))]
  const visibleGames = games.filter((g) => filter === 'All' || g.concept === filter)
  const visibleSoon = (data?.comingSoon || []).filter((g) => filter === 'All' || g.concept === filter)
  const nextPlayable = games.find((g) => g.available && g.unlocked)

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <section aria-label="Continue playing" className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col lg:flex-row items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-lg">
          <div className="w-24 h-24 rounded-2xl bg-yellow-soft border-2 border-yellow p-1.5 shrink-0 overflow-hidden">
            <img src="/assets/yuta_waving.jpg" alt="Yuta waving" className="w-full h-full object-cover rounded-lg" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-violet-deep uppercase tracking-wider">Python Arcade · Path 1</span>
            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-ink">Play &amp; Master Python</h1>
            <p className="font-body text-body-lg text-ink-muted">Earn stars by solving puzzles with sequence, loops and clear code.</p>
          </div>
        </div>
        <div className="flex flex-col items-start lg:items-end gap-gutter-sm">
          {nextPlayable && (
            <button
              type="button"
              onClick={() => navigate(nextPlayable.route!)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-violet text-on-violet border-2 border-violet-deep border-b-4 hover:bg-violet-deep font-label text-label-lg"
            >
              <Icon name="play_arrow" filled /> {nextPlayable.completedLevels ? 'Continue' : 'Play'} {nextPlayable.title}
            </button>
          )}
          <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow">
            <Icon name="star" className="text-title-md text-yellow-deep" filled />
            <span className="tabular-nums">{totalStars} stars earned</span>
          </span>
          {!data?.guest && (
            <Link to="/gallery" className="inline-flex items-center gap-1.5 font-label text-label-md text-violet-deep underline">
              <Icon name="image" className="text-title-md" /> Class gallery
            </Link>
          )}
        </div>
      </section>

      {data?.guest && (
        <div className="rounded-xl bg-violet-soft border-2 border-violet p-gutter-md flex items-center gap-gutter-sm text-body-md text-on-violet-soft">
          <Icon name="info" className="text-title-md" />
          <span>Guest preview — you can try the games, but stars and XP only count when you sign in.</span>
        </div>
      )}
      {error && <p className="text-body-md text-coral-deep">{error}</p>}

      <section aria-label="World map and concept filters" className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-ink">World Map · Path 1</h2>
          <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter games by concept">
            {filters.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-full font-label text-label-md border-2 transition-colors ${
                  filter === f
                    ? 'bg-violet text-on-violet border-violet-deep'
                    : 'bg-light-surface-container-lowest text-ink-muted hover:text-ink border-cream-border'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          {visibleGames.map((game) => (
            <div
              key={game.id}
              className={`rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-sm ${
                game.unlocked && game.available ? 'hover:border-violet' : 'opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-gutter-sm">
                <div className={`w-14 h-14 rounded-lg border-2 flex items-center justify-center ${TONE_CLASSES[game.tone]}`}>
                  <Icon name={game.icon} className="text-display-lg-mobile" />
                </div>
                <span className={`px-3 py-1 rounded-full font-label text-label-sm border ${
                  game.completed
                    ? 'bg-mint-soft text-on-mint-soft border-mint'
                    : game.unlocked && game.available
                      ? 'bg-violet-soft text-on-violet-soft border-violet'
                      : 'bg-cream-dim text-ink-muted border-cream-border'
                }`}>
                  {game.completed ? 'Completed' : game.unlocked && game.available ? 'Open' : 'Locked'}
                </span>
              </div>
              <h3 className="font-headline text-headline-sm text-ink">{game.title}</h3>
              <p className="font-body text-body-sm text-ink-muted">{game.concept} · {game.difficulty}</p>
              <div className="flex items-center gap-1 text-yellow-deep">
                {[0, 1, 2].map((i) => (
                  <Icon key={i} name="star" filled={i < Math.min(3, Math.round(game.stars / Math.max(1, game.completedLevels)))} className="text-title-md" />
                ))}
                <span className="font-label text-label-sm text-ink-muted ml-1 tabular-nums">{game.stars} / {game.maxStars}</span>
              </div>
              {game.unlocked && game.available ? (
                <button
                  type="button"
                  onClick={() => navigate(game.route!)}
                  className="mt-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-violet text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-md hover:bg-violet-deep"
                >
                  <Icon name="play_arrow" filled /> Play · {game.completedLevels}/{game.levels} levels
                </button>
              ) : (
                <p className="mt-auto font-body text-body-sm text-ink-muted">
                  {!game.available
                    ? `Finish ${game.unlockAfterLevels} ${game.unlockGame === 'robot-maze' ? 'Robot Maze' : ''} levels to unlock`
                    : `Complete Lesson ${game.unlockLesson} to unlock`}
                </p>
              )}
            </div>
          ))}

          {visibleSoon.map((game) => (
            <div key={game.title} className="rounded-xl bg-light-surface-container-low border-2 border-cream-border p-gutter-lg flex flex-col gap-gutter-sm opacity-75">
              <div className="flex items-start justify-between gap-gutter-sm">
                <div className={`w-14 h-14 rounded-lg border-2 flex items-center justify-center ${TONE_CLASSES[game.tone]}`}>
                  <Icon name={game.icon} className="text-display-lg-mobile" />
                </div>
                <span className="px-3 py-1 rounded-full bg-cream text-ink-muted border border-cream-border font-label text-label-sm">Coming soon</span>
              </div>
              <h3 className="font-headline text-headline-sm text-ink">{game.title}</h3>
              <p className="font-body text-body-sm text-ink-muted">{game.concept}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-gutter-md text-body-md text-ink-muted">
        <Link to="/learn" className="font-label text-label-md text-violet-deep underline">Back to lessons</Link>
        <span>·</span>
        <span>Three stars per level: solved, within the target code size, and no hints.</span>
      </div>
    </main>
  )
}
