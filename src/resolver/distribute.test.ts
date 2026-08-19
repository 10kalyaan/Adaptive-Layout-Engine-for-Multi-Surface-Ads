import { describe, expect, it } from 'vitest'
import { distribute } from './distribute'

describe('distribute', () => {
  it('with enough space, gives each item at least its basis, extra proportional to grow, never past max', () => {
    // totalBasis=60, leftover=40, totalGrow=4 -> a gets basis+40*(1/4)=50, b gets basis+40*(3/4)=50
    const sizes = distribute(100, [
      { id: 'a', basis: 40, min: 24, max: 100, grow: 1 },
      { id: 'b', basis: 20, min: 10, max: 100, grow: 3 },
    ])

    expect(sizes.a).toBeCloseTo(50)
    expect(sizes.b).toBeCloseTo(50)
    expect(sizes.a!).toBeGreaterThanOrEqual(40)
    expect(sizes.b!).toBeGreaterThanOrEqual(20)
    expect(sizes.a!).toBeLessThanOrEqual(100)
    expect(sizes.b!).toBeLessThanOrEqual(100)
  })

  it('clamps a fast-growing item at its max instead of overshooting', () => {
    // totalBasis=64, leftover=36, totalGrow=2 -> a would get 40+18=58, b would get 24+18=42, but b's max is 36
    const sizes = distribute(100, [
      { id: 'a', basis: 40, min: 24, max: 64, grow: 1 },
      { id: 'b', basis: 24, min: 16, max: 36, grow: 1 },
    ])

    expect(sizes.a).toBeCloseTo(58)
    expect(sizes.b).toBe(36) // clamped, not 42
  })

  it('with too little space, shrinks both below basis but not below min, proportional to basis', () => {
    // totalBasis=64, leftover=-14 -> a gets 40-14*(40/64)=31.25, b gets 24-14*(24/64)=18.75
    const sizes = distribute(50, [
      { id: 'a', basis: 40, min: 24, max: 64, grow: 1 },
      { id: 'b', basis: 24, min: 16, max: 36, grow: 1 },
    ])

    expect(sizes.a).toBeCloseTo(31.25)
    expect(sizes.b).toBeCloseTo(18.75)
    expect(sizes.a!).toBeLessThan(40)
    expect(sizes.b!).toBeLessThan(24)
    expect(sizes.a!).toBeGreaterThanOrEqual(24)
    expect(sizes.b!).toBeGreaterThanOrEqual(16)
  })

  it('floors an item at its min when shrinking would otherwise push it lower', () => {
    // totalBasis=64, leftover=-40 -> a would get 40-25=15, but a's min is 24
    const sizes = distribute(24, [
      { id: 'a', basis: 40, min: 24, max: 64, grow: 1 },
      { id: 'b', basis: 24, min: 5, max: 36, grow: 1 },
    ])

    expect(sizes.a).toBe(24) // floored, not 15
  })

  it('with exactly enough space, lands each item exactly at its basis', () => {
    const sizes = distribute(64, [
      { id: 'a', basis: 40, min: 24, max: 64, grow: 1 },
      { id: 'b', basis: 24, min: 16, max: 36, grow: 1 },
    ])

    expect(sizes.a).toBe(40)
    expect(sizes.b).toBe(24)
  })
})
