import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { YutaAvatar } from '../components/YutaCard'
import { useSettings } from '../context/SettingsContext'
import type { TextSize, Theme } from '../lib/settings'

type Outfit = { id: string; name: string; description: string; accessory: string; minLevel: number; unlocked: boolean }

const TEXT_SIZES: Array<{ id: TextSize; label: string; sample: string }> = [
  { id: 'normal', label: 'Normal', sample: 'text-body-md' },
  { id: 'large', label: 'Large', sample: 'text-title-lg' },
  { id: 'xlarge', label: 'Extra large', sample: 'text-headline-sm' },
]

const THEMES: Array<{ id: Theme; label: string; icon: string; description: string }> = [
  { id: 'light', label: 'Light', icon: 'light_mode', description: 'Warm cream background with dark ink.' },
  { id: 'dark', label: 'Dark', icon: 'dark_mode', description: 'Deep violet-night background with soft light text.' },
]

export function SettingsPage() {
  const { settings, update, saving } = useSettings()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [outfitError, setOutfitError] = useState('')
  const [password, setPassword] = useState({ current: '', next: '', confirm: '' })
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [passwordMsg, setPasswordMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)

  const loadOutfits = useCallback(async () => {
    try {
      const res = await fetch('/api/me/profile', { credentials: 'include' })
      if (!res.ok) return
      const data = await res.json()
      setOutfits(data.outfits || [])
    } catch {
      // Outfits are optional on this screen; preferences still work offline for guests.
    }
  }, [])

  useEffect(() => { void loadOutfits() }, [loadOutfits])

  async function save(patch: Parameters<typeof update>[0], okMessage: string) {
    setError('')
    setNotice('')
    const result = await update(patch)
    if (result.error) setError(result.error)
    else setNotice(okMessage)
  }

  async function chooseOutfit(outfit: Outfit) {
    setError('')
    setNotice('')
    setOutfitError('')
    if (!outfit.unlocked) {
      setOutfitError(`${outfit.name} unlocks at Level ${outfit.minLevel}. Keep learning to reach it — outfits are never bought with money.`)
      return
    }
    const result = await update({ outfit: outfit.id })
    if (result.error) setOutfitError(result.error)
    else setNotice(`${outfit.name} equipped. Yuta will wear it across IDEArena.`)
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault()
    setPasswordMsg(null)
    if (password.next !== password.confirm) {
      setPasswordMsg({ tone: 'err', text: 'The new passwords do not match.' })
      return
    }
    setPasswordBusy(true)
    try {
      const res = await fetch('/api/me/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ currentPassword: password.current, newPassword: password.next }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setPasswordMsg({ tone: 'err', text: data.error || 'Could not change your password.' })
      } else {
        setPasswordMsg({ tone: 'ok', text: 'Password changed. Use your new password next time you sign in.' })
        setPassword({ current: '', next: '', confirm: '' })
      }
    } catch {
      setPasswordMsg({ tone: 'err', text: 'Could not reach the server. Try again.' })
    } finally {
      setPasswordBusy(false)
    }
  }

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-section">
      <div>
        <h1 className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">Settings</h1>
        <p className="font-body text-body-lg text-ink-muted">Make IDEArena comfortable for you. Changes apply right away and follow your account.</p>
      </div>

      {error && <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{error}</div>}
      {notice && <div role="status" className="rounded-md bg-mint-soft border-2 border-mint text-on-mint-soft p-gutter-sm font-body text-body-md">{notice}</div>}

      {/* Theme */}
      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md" aria-labelledby="settings-theme">
        <div>
          <h2 id="settings-theme" className="font-display text-headline-md text-ink">Theme</h2>
          <p className="font-body text-body-md text-ink-muted">Pick the palette that is easiest on your eyes.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md" role="radiogroup" aria-labelledby="settings-theme">
          {THEMES.map((theme) => {
            const active = settings.theme === theme.id
            return (
              <button
                key={theme.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => save({ theme: theme.id }, `${theme.label} theme on.`)}
                className={`text-left rounded-lg border-2 p-gutter-md flex items-start gap-gutter-sm transition-colors duration-state-change ${
                  active ? 'bg-violet-soft border-ink border-b-4' : 'bg-cream border-cream-border hover:border-ink'
                }`}
              >
                <span className={`w-11 h-11 shrink-0 rounded-md border-2 flex items-center justify-center ${active ? 'bg-violet text-on-violet border-violet-deep' : 'bg-cream-dim border-cream-border'}`}>
                  <Icon name={theme.icon} className="text-title-lg" filled />
                </span>
                <span className="flex flex-col gap-0.5 flex-1">
                  <span className="font-label text-label-lg text-ink inline-flex items-center gap-1.5">
                    {theme.label}
                    {active && <Icon name="check_circle" className="text-title-md text-violet-deep" filled />}
                  </span>
                  <span className="font-body text-body-sm text-ink-muted">{theme.description}</span>
                  <span className="font-label text-label-sm text-violet-deep mt-1">{active ? 'Selected' : 'Choose'}</span>
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Accessibility */}
      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md" aria-labelledby="settings-access">
        <div>
          <h2 id="settings-access" className="font-display text-headline-md text-ink">Reading &amp; motion</h2>
          <p className="font-body text-body-md text-ink-muted">Bigger text and calmer motion help every screen fit the way you learn best.</p>
        </div>

        <fieldset className="flex flex-col gap-gutter-sm">
          <legend className="font-label text-label-md text-ink mb-1">Text size</legend>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            {TEXT_SIZES.map((size) => {
              const active = settings.textSize === size.id
              return (
                <button
                  key={size.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => save({ textSize: size.id }, `Text size set to ${size.label}.`)}
                  className={`rounded-lg border-2 px-gutter-md py-gutter-sm text-left flex flex-col gap-1 transition-colors duration-state-change ${
                    active ? 'bg-violet-soft border-ink border-b-4' : 'bg-cream border-cream-border hover:border-ink'
                  }`}
                >
                  <span className="font-label text-label-md text-ink inline-flex items-center gap-1.5">
                    {size.label}
                    {active && <Icon name="check_circle" className="text-title-md text-violet-deep" filled />}
                  </span>
                  <span className={`${size.sample} text-ink-muted font-body`}>print("Hello!")</span>
                </button>
              )
            })}
          </div>
        </fieldset>

        <ToggleRow
          icon="animation"
          label="Reduce motion"
          description="Turn off slide, bounce and hover motion when you prefer a calmer screen."
          checked={settings.reducedMotion}
          onChange={(next) => save({ reducedMotion: next }, next ? 'Reduced motion on.' : 'Reduced motion off.')}
        />
      </section>

      {/* Sound + language */}
      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md" aria-labelledby="settings-sound">
        <div>
          <h2 id="settings-sound" className="font-display text-headline-md text-ink">Sound &amp; language</h2>
          <p className="font-body text-body-md text-ink-muted">Short chimes celebrate correct answers in live battles.</p>
        </div>
        <ToggleRow
          icon={settings.sound ? 'volume_up' : 'volume_off'}
          label="Sound effects"
          description="Play a short chime when you answer correctly or win a battle."
          checked={settings.sound}
          onChange={(next) => save({ sound: next }, next ? 'Sound effects on.' : 'Sound effects off.')}
        />
        <div className="rounded-md bg-cream border-2 border-cream-border px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <p className="font-label text-label-md text-ink inline-flex items-center gap-1.5"><Icon name="translate" className="text-title-md text-violet-deep" /> Language</p>
            <p className="font-body text-body-sm text-ink-muted">English (US) is selected. More languages are on the way.</p>
          </div>
          <span className="pill bg-cream-dim text-ink border-2 border-cream-border">English (US)</span>
        </div>
      </section>

      {/* Yuta outfits */}
      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md" aria-labelledby="settings-outfits">
        <div>
          <h2 id="settings-outfits" className="font-display text-headline-md text-ink">Yuta outfits</h2>
          <p className="font-body text-body-md text-ink-muted">Dress your robot tutor as you level up. Outfits unlock with XP levels — they are never bought with money.</p>
        </div>
        {outfitError && <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{outfitError}</div>}
        {outfits.length ? (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {outfits.map((outfit) => {
              const active = settings.outfit === outfit.id
              return (
                <li
                  key={outfit.id}
                  className={`rounded-lg border-2 p-gutter-md flex items-center gap-gutter-md ${
                    active ? 'bg-violet-soft border-ink border-b-4' : outfit.unlocked ? 'bg-cream border-cream-border' : 'bg-cream-dim border-cream-border'
                  }`}
                >
                  <span className="relative shrink-0">
                    <YutaAvatar outfit={outfit.id} mood="waving" className={`w-16 h-16 ${outfit.unlocked ? '' : 'opacity-60 grayscale'}`} />
                    <span aria-hidden="true" className="absolute -right-1.5 -bottom-1.5 w-7 h-7 rounded-full bg-light-surface-container-lowest border-2 border-ink flex items-center justify-center text-body-sm">
                      {outfit.accessory}
                    </span>
                  </span>
                  <div className="flex-1 flex flex-col gap-1">
                    <p className="font-label text-label-md text-ink inline-flex items-center gap-1.5 flex-wrap">
                      {outfit.name}
                      {!outfit.unlocked && <span className="pill bg-cream text-ink-muted border-2 border-cream-border"><Icon name="lock" className="text-label-md" /> Level {outfit.minLevel}</span>}
                    </p>
                    <p className="font-body text-body-sm text-ink-muted">{outfit.description}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {active ? (
                        <span className="pill bg-mint-soft text-on-mint-soft border-2 border-mint"><Icon name="check_circle" filled className="text-title-md" /> Equipped</span>
                      ) : outfit.unlocked ? (
                        <Button variant="violet" className="!px-3 !py-1.5 !text-label-sm" icon="checkroom" disabled={saving} onClick={() => chooseOutfit(outfit)}>Wear outfit</Button>
                      ) : (
                        <span className="font-label text-label-sm text-ink-subtle">Reach Level {outfit.minLevel} to unlock</span>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="font-body text-body-sm text-ink-subtle">Outfit list is unavailable right now. Try reloading the page.</p>
        )}
      </section>

      {/* Password */}
      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md" aria-labelledby="settings-password">
        <div>
          <h2 id="settings-password" className="font-display text-headline-md text-ink">Change password</h2>
          <p className="font-body text-body-md text-ink-muted">Use at least 6 characters (8 for teacher and admin accounts).</p>
        </div>
        {passwordMsg && (
          <div
            role={passwordMsg.tone === 'err' ? 'alert' : 'status'}
            className={`rounded-md border-2 p-gutter-sm font-body text-body-md ${passwordMsg.tone === 'err' ? 'bg-coral-soft border-coral text-on-coral-soft' : 'bg-mint-soft border-mint text-on-mint-soft'}`}
          >
            {passwordMsg.text}
          </div>
        )}
        <form onSubmit={changePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-ink">Current password</span>
            <input type="password" autoComplete="current-password" required value={password.current} onChange={(e) => setPassword((p) => ({ ...p, current: e.target.value }))} className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-ink">New password</span>
            <input type="password" autoComplete="new-password" required minLength={6} value={password.next} onChange={(e) => setPassword((p) => ({ ...p, next: e.target.value }))} className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-ink">Confirm new password</span>
            <input type="password" autoComplete="new-password" required minLength={6} value={password.confirm} onChange={(e) => setPassword((p) => ({ ...p, confirm: e.target.value }))} className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
          </label>
          <div className="sm:col-span-3">
            <Button type="submit" icon="lock_reset" disabled={passwordBusy || !password.current || !password.next}>{passwordBusy ? 'Saving…' : 'Update password'}</Button>
          </div>
        </form>
      </section>
    </main>
  )
}

function ToggleRow({ icon, label, description, checked, onChange }: {
  icon: string
  label: string
  description: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="rounded-md bg-cream border-2 border-cream-border px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
      <div className="flex items-start gap-gutter-sm">
        <span className="w-10 h-10 shrink-0 rounded-md bg-violet-soft border-2 border-violet flex items-center justify-center">
          <Icon name={icon} className="text-title-lg text-violet-deep" filled />
        </span>
        <div>
          <p className="font-label text-label-md text-ink">{label}</p>
          <p className="font-body text-body-sm text-ink-muted">{description}</p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`shrink-0 w-14 h-8 rounded-full border-2 border-ink flex items-center px-1 transition-colors duration-state-change ${checked ? 'bg-mint justify-end' : 'bg-cream-dim justify-start'}`}
      >
        <span className="w-5 h-5 rounded-full bg-light-surface-container-lowest border-2 border-ink flex items-center justify-center">
          <Icon name={checked ? 'check' : 'close'} className="text-label-sm text-ink" />
        </span>
      </button>
      <span className="sr-only" aria-live="polite">{label}: {checked ? 'on' : 'off'}</span>
    </div>
  )
}
