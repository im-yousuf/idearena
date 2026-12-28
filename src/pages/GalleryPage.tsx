import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Button } from '../components/Button'
import { useAuth } from '../context/AuthContext'

type Artwork = {
  id: number
  title: string
  width: number
  height: number
  tiles: string[]
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
  reviewedAt: string | null
  studentId: number
  studentName: string
  className: string
  classId: number
}

const STATUS_STYLES: Record<Artwork['status'], string> = {
  pending: 'bg-yellow-soft text-on-yellow-soft border-yellow',
  approved: 'bg-mint-soft text-on-mint-soft border-mint',
  rejected: 'bg-coral-soft text-on-coral-soft border-coral',
}

const STATUS_LABELS: Record<Artwork['status'], string> = {
  pending: 'Waiting for approval',
  approved: 'Approved',
  rejected: 'Not approved',
}

function PixelArt({ artwork, tone = 'violet' }: { artwork: Artwork; tone?: 'violet' | 'neutral' }) {
  return (
    <div
      className="grid gap-[2px] rounded-lg border-2 border-ink bg-light-surface-container-lowest p-2 w-full max-w-[240px]"
      style={{ gridTemplateColumns: `repeat(${artwork.width}, minmax(0, 1fr))` }}
      role="img"
      aria-label={`${artwork.title} by ${artwork.studentName}`}
    >
      {Array.from({ length: artwork.height }, (_, r) =>
        Array.from({ length: artwork.width }, (_, c) => {
          const filled = artwork.tiles[r]?.[c] === '#'
          return (
            <span
              key={`${r}-${c}`}
              className={`aspect-square rounded-[2px] ${
                filled
                  ? tone === 'violet'
                    ? 'bg-violet'
                    : 'bg-ink'
                  : 'bg-cream-dim'
              }`}
            />
          )
        }),
      )}
    </div>
  )
}

export function GalleryPage() {
  const { user } = useAuth()
  const [artworks, setArtworks] = useState<Artwork[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const isTeacher = user?.role === 'teacher' || user?.role === 'admin'

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/gallery', { credentials: 'include' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not load the gallery.')
      setArtworks(data.artworks || [])
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the gallery.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function review(id: number, status: 'approved' | 'rejected') {
    setBusyId(id)
    setNotice('')
    try {
      const res = await fetch(`/api/teacher/gallery/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not update the artwork.')
      setNotice(status === 'approved' ? 'Artwork approved and added to the class gallery.' : 'Artwork sent back as not approved.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the artwork.')
    } finally {
      setBusyId(null)
    }
  }

  const pending = artworks.filter((a) => a.status === 'pending')
  const reviewed = artworks.filter((a) => a.status !== 'pending')

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <section aria-label="Class gallery header" className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-16 h-16 rounded-xl bg-violet-soft border-2 border-violet flex items-center justify-center shrink-0">
            <Icon name="image" className="text-display-lg-mobile text-violet-deep" filled />
          </div>
          <div>
            <span className="font-label text-label-sm text-violet-deep uppercase tracking-wider">Pixel Painter</span>
            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-ink">Class Gallery</h1>
            <p className="font-body text-body-md text-ink-muted">
              {isTeacher ? 'Approve student free-art masterpieces before they appear in the class gallery.' : 'Free-art masterpieces approved by your teacher.'}
            </p>
          </div>
        </div>
        <Link
          to={isTeacher ? '/teacher' : '/games/pixel-painter/10'}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-light-surface-container-lowest text-ink border-2 border-cream-border font-label text-label-md hover:border-violet"
        >
          <Icon name="arrow_back" /> {isTeacher ? 'Teacher dashboard' : 'Pixel Painter'}
        </Link>
      </section>

      {error && <p role="alert" className="text-body-md text-coral-deep">{error}</p>}
      {notice && <p role="status" className="rounded-md bg-mint-soft border-2 border-mint text-on-mint-soft p-gutter-sm font-body text-body-md">{notice}</p>}

      {loading ? (
        <p className="font-body text-body-lg text-ink-muted" role="status">Loading gallery…</p>
      ) : (
        <>
          {isTeacher && (
            <section aria-label="Artworks waiting for approval" className="flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md text-ink">Waiting for approval {pending.length ? `(${pending.length})` : ''}</h2>
              {pending.length ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                  {pending.map((art) => (
                    <article key={art.id} className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-md flex flex-col gap-gutter-sm">
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div>
                          <h3 className="font-headline text-headline-sm text-ink">{art.title}</h3>
                          <p className="font-body text-body-sm text-ink-muted">{art.studentName} · {art.className}</p>
                        </div>
                        <span className={`pill border-2 shrink-0 ${STATUS_STYLES[art.status]}`}>{STATUS_LABELS[art.status]}</span>
                      </div>
                      <PixelArt artwork={art} />
                      <div className="flex flex-wrap gap-gutter-sm mt-auto pt-gutter-sm">
                        <Button type="button" icon="check" disabled={busyId === art.id} onClick={() => void review(art.id, 'approved')}>
                          {busyId === art.id ? 'Saving…' : 'Approve'}
                        </Button>
                        <Button type="button" variant="white" icon="close" disabled={busyId === art.id} onClick={() => void review(art.id, 'rejected')}>
                          Not approved
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl bg-cream border-2 border-cream-border p-gutter-lg font-body text-body-md text-ink-muted">
                  No artworks are waiting for approval right now.
                </p>
              )}
            </section>
          )}

          <section aria-label={isTeacher ? 'Reviewed artworks' : 'Class gallery artworks'} className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-ink">
              {isTeacher ? 'Reviewed artworks' : 'Approved artworks'}
            </h2>
            {(isTeacher ? reviewed : artworks).length ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                {(isTeacher ? reviewed : artworks).map((art) => {
                  const own = !isTeacher && art.studentId === user?.id
                  return (
                    <article key={art.id} className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-md flex flex-col gap-gutter-sm">
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div>
                          <h3 className="font-headline text-headline-sm text-ink">{art.title}</h3>
                          <p className="font-body text-body-sm text-ink-muted">
                            {own ? 'Your artwork' : art.studentName}{isTeacher ? ` · ${art.className}` : ''}
                          </p>
                        </div>
                        <span className={`pill border-2 shrink-0 ${STATUS_STYLES[art.status]}`}>
                          {art.status === 'pending' ? 'Awaiting teacher' : STATUS_LABELS[art.status]}
                        </span>
                      </div>
                      <PixelArt artwork={art} tone={art.status === 'approved' ? 'violet' : 'neutral'} />
                    </article>
                  )
                })}
              </div>
            ) : (
              <p className="rounded-xl bg-cream border-2 border-cream-border p-gutter-lg font-body text-body-md text-ink-muted">
                {isTeacher
                  ? 'Approved student artwork will appear here.'
                  : 'No approved artworks yet. Finish the Masterpiece level in Pixel Painter and ask your teacher to approve your free art.'}
              </p>
            )}
          </section>
        </>
      )}
    </main>
  )
}
