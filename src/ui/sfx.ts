// Light, original sound effects synthesised with the Web Audio API (no audio files, no samples).
// Purely cosmetic: nothing here reads or changes game state.
export type Sfx = 'tap' | 'onAir' | 'clip' | 'reveal' | 'publish' | 'cash' | 'weekUp' | 'weekDown' | 'achievement' | 'bad' | 'laugh' | 'gasp' | 'studioUp'

let ctx: AudioContext | null = null
let enabled = true
try { enabled = (typeof localStorage !== 'undefined' ? localStorage.getItem('mic-mogul/sound') : null) !== 'off' } catch { /* storage blocked */ }

export const soundEnabled = () => enabled
export function setSoundEnabled(on: boolean) {
  enabled = on
  try { localStorage.setItem('mic-mogul/sound', on ? 'on' : 'off') } catch { /* storage blocked */ }
  if (on) play('tap')
}

function audio(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch { return null }
}

function tone(a: AudioContext, freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.12, slideTo?: number) {
  const o = a.createOscillator()
  const gn = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, a.currentTime + start)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + start + dur)
  gn.gain.setValueAtTime(0.0001, a.currentTime + start)
  gn.gain.exponentialRampToValueAtTime(vol, a.currentTime + start + 0.012)
  gn.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur)
  o.connect(gn).connect(a.destination)
  o.start(a.currentTime + start)
  o.stop(a.currentTime + start + dur + 0.02)
}

const NOTES = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E4: 329.63, G4: 392, C4: 261.63, A4: 440, F4: 349.23 }

export function play(name: Sfx) {
  const a = audio()
  if (!a) return
  try {
    switch (name) {
      case 'tap': tone(a, 660, 0, 0.05, 'triangle', 0.05); break
      case 'onAir': tone(a, NOTES.A4, 0, 0.12, 'square', 0.04); tone(a, NOTES.A5, 0.13, 0.2, 'square', 0.04); break
      case 'clip': tone(a, NOTES.E5, 0, 0.08, 'triangle', 0.08); tone(a, NOTES.A5, 0.07, 0.14, 'triangle', 0.08); break
      case 'reveal': tone(a, NOTES.C5, 0, 0.5, 'sine', 0.07, NOTES.C6); tone(a, NOTES.G5, 0.15, 0.5, 'sine', 0.05); break
      case 'publish': [NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6].forEach((f, i) => tone(a, f, i * 0.08, 0.22, 'triangle', 0.08)); break
      case 'cash': tone(a, 1318.5, 0, 0.07, 'square', 0.035); tone(a, 1975.5, 0.07, 0.18, 'square', 0.035); break
      case 'weekUp': tone(a, NOTES.G4, 0, 0.12, 'triangle', 0.07); tone(a, NOTES.C5, 0.1, 0.22, 'triangle', 0.07); break
      case 'weekDown': tone(a, NOTES.E4, 0, 0.14, 'triangle', 0.06); tone(a, NOTES.C4, 0.12, 0.26, 'triangle', 0.06); break
      case 'achievement': [NOTES.G4, NOTES.C5, NOTES.E5, NOTES.G5, NOTES.E5, NOTES.G5].forEach((f, i) => tone(a, f, i * 0.09, i === 5 ? 0.45 : 0.12, 'square', 0.04)); break
      case 'bad': tone(a, 220, 0, 0.3, 'sawtooth', 0.04, 140); break
      // a little three-note chuckle
      case 'laugh': [NOTES.E5, NOTES.D5, NOTES.E5].forEach((f, i) => tone(a, f, i * 0.07, 0.06, 'triangle', 0.05)); break
      case 'gasp': tone(a, 300, 0, 0.35, 'sine', 0.06, 620); break
      case 'studioUp': [NOTES.C5, NOTES.G5, NOTES.E5, NOTES.C6].forEach((f, i) => tone(a, f, i * 0.1, 0.3, 'triangle', 0.06)); break
    }
  } catch { /* audio is optional */ }
}

// ---- reduced motion: follows the system setting unless the player picks one (cosmetic only)
export type MotionPref = 'system' | 'reduced' | 'full'
let motion: MotionPref = 'system'
try { const m = typeof localStorage !== 'undefined' ? localStorage.getItem('mic-mogul/motion') : null; if (m === 'reduced' || m === 'full') motion = m } catch { /* storage blocked */ }
export const motionPref = () => motion
export function reducedMotion(): boolean {
  if (motion !== 'system') return motion === 'reduced'
  try { return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
}
export function applyMotion() {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('reduce-motion', motion === 'reduced')
  document.documentElement.classList.toggle('motion-full', motion === 'full')
}
export function setMotionPref(m: MotionPref) {
  motion = m
  try { localStorage.setItem('mic-mogul/motion', m) } catch { /* storage blocked */ }
  applyMotion()
}
