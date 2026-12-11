/**
 * Seeded, serializable pseudo-random number generator (mulberry32).
 * The whole simulation draws randomness from a single Rng whose state lives
 * in GameState, so identical seeds + identical decisions reproduce identical careers.
 */
export class Rng {
  state: number

  constructor(seed: number) {
    this.state = seed >>> 0
  }

  /** Uniform float in [0, 1). */
  next(): number {
    let t = (this.state = (this.state + 0x6d2b79f5) >>> 0)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  range(min: number, max: number): number {
    return min + (max - min) * this.next()
  }

  int(min: number, maxInclusive: number): number {
    return Math.floor(this.range(min, maxInclusive + 1))
  }

  chance(p: number): boolean {
    return this.next() < clamp(p, 0, 1)
  }

  pick<T>(arr: readonly T[]): T {
    if (arr.length === 0) throw new Error('Rng.pick on empty array')
    return arr[Math.floor(this.next() * arr.length)]
  }

  /** Approximately normal (Irwin–Hall, 4 draws), mean 0, sd ~1, bounded to ±~3.5. */
  normal(): number {
    return (this.next() + this.next() + this.next() + this.next() - 2) * Math.sqrt(3)
  }

  shuffle<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr
  }

  weighted<T>(items: readonly T[], weight: (t: T) => number): T {
    let total = 0
    for (const it of items) total += Math.max(0, weight(it))
    if (total <= 0) return this.pick(items)
    let r = this.next() * total
    for (const it of items) {
      r -= Math.max(0, weight(it))
      if (r <= 0) return it
    }
    return items[items.length - 1]
  }
}

export function clamp(v: number, min: number, max: number): number {
  if (Number.isNaN(v)) return min
  return v < min ? min : v > max ? max : v
}

/** Derive a stable integer seed from a string (for user-entered seeds). */
export function hashSeed(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
