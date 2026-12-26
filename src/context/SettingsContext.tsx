import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { applySettings, normalizeSettings, readLocalSettings } from '../lib/settings'
import type { Settings } from '../lib/settings'
import { useAuth } from './AuthContext'

type SettingsValue = {
  settings: Settings
  saving: boolean
  update: (patch: Partial<Settings>) => Promise<{ error?: string }>
  reload: () => Promise<void>
}

const SettingsContext = createContext<SettingsValue>({
  settings: readLocalSettings(),
  saving: false,
  update: async () => ({}),
  reload: async () => {},
})

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [settings, setSettings] = useState<Settings>(() => readLocalSettings())
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    applySettings(settings)
  }, [settings])

  const loadFromServer = useCallback(async () => {
    if (!user) return
    try {
      const res = await fetch('/api/me/settings', { credentials: 'include' })
      if (!res.ok) return
      const data = await res.json()
      if (data?.settings) setSettings(normalizeSettings(data.settings))
    } catch {
      // Offline: keep the locally stored preferences.
    }
  }, [user])

  useEffect(() => {
    void loadFromServer()
  }, [loadFromServer])

  const update = useCallback(async (patch: Partial<Settings>): Promise<{ error?: string }> => {
    const previous = settings
    setSettings(normalizeSettings({ ...settings, ...patch }))
    if (!user) return {}
    setSaving(true)
    try {
      const res = await fetch('/api/me/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(patch),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        // e.g. an outfit above the student's level: roll back and explain.
        setSettings(previous)
        return { error: data.error || 'Could not save that setting.' }
      }
      if (data?.settings) setSettings(normalizeSettings(data.settings))
      return {}
    } catch {
      setSettings(previous)
      return { error: 'Could not reach the server. Try again.' }
    } finally {
      setSaving(false)
    }
  }, [settings, user])

  return (
    <SettingsContext.Provider value={{ settings, saving, update, reload: loadFromServer }}>
      {children}
    </SettingsContext.Provider>
  )
}

export const useSettings = () => useContext(SettingsContext)
