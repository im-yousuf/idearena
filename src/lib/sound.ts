/**
 * Tiny WebAudio chimes for correct answers and celebrations. Respects the
 * "Sound" preference (PRD §5 Settings) and never throws when audio is blocked.
 */
import { readLocalSettings } from './settings'

type SoundKind = 'correct' | 'wrong' | 'win' | 'join'

let audio: AudioContext | null = null

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  try {
    if (!audio) audio = new Ctor()
    if (audio.state === 'suspended') void audio.resume()
    return audio
  } catch {
    return null
  }
}

export function playChime(kind: SoundKind): void {
  if (!readLocalSettings().sound) return
  const ctx = context()
  if (!ctx) return
  const notes: Record<SoundKind, Array<[number, number]>> = {
    correct: [[660, 0], [880, 0.09]],
    wrong: [[240, 0], [190, 0.1]],
    win: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3]],
    join: [[440, 0]],
  }
  const now = ctx.currentTime
  for (const [freq, offset] of notes[kind]) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + offset)
    gain.gain.setValueAtTime(0.0001, now + offset)
    gain.gain.exponentialRampToValueAtTime(0.08, now + offset + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now + offset)
    osc.stop(now + offset + 0.24)
  }
}
