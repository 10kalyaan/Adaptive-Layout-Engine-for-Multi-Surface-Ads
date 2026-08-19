import { describe, expect, it } from 'vitest'
import { overlaps } from './checks'
import type { Rect } from './strategies'
import { grid2x2, horizontalBand, pickStrategy, verticalStack } from './strategies'

function expectFiveRegionsInBoundsAndNonOverlapping(
  regions: Record<string, Rect>,
  box: { x: number; y: number; width: number; height: number },
) {
  const rects = Object.values(regions)

  expect(rects).toHaveLength(5)
  expect(Object.keys(regions).sort()).toEqual(
    ['action', 'branding', 'hero', 'primary', 'secondary'].sort(),
  )

  for (const rect of rects) {
    expect(rect.x).toBeGreaterThanOrEqual(box.x)
    expect(rect.y).toBeGreaterThanOrEqual(box.y)
    expect(rect.x + rect.width).toBeLessThanOrEqual(box.x + box.width)
    expect(rect.y + rect.height).toBeLessThanOrEqual(box.y + box.height)
  }

  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      expect(overlaps(rects[i]!, rects[j]!)).toBe(false)
    }
  }
}

describe('pickStrategy', () => {
  it('picks verticalStack for a tall box', () => {
    expect(pickStrategy({ x: 0, y: 0, width: 320, height: 420 })).toBe(verticalStack)
  })

  it('picks horizontalBand for a wide box', () => {
    expect(pickStrategy({ x: 0, y: 0, width: 1920, height: 250 })).toBe(horizontalBand)
  })

  it('picks grid2x2 for a square-ish box', () => {
    expect(pickStrategy({ x: 0, y: 0, width: 1080, height: 1080 })).toBe(grid2x2)
  })

  it('throws only for a degenerate box (defensive fallback)', () => {
    expect(() => pickStrategy({ x: 0, y: 0, width: 0, height: 300 })).toThrow(
      'box has no usable space',
    )
    expect(() => pickStrategy({ x: 0, y: 0, width: 300, height: 0 })).toThrow(
      'box has no usable space',
    )
  })
})

describe('verticalStack', () => {
  const box = { x: 0, y: 0, width: 320, height: 420 }
  const regions = verticalStack(box)

  it('returns 5 in-bounds, non-overlapping regions', () => {
    expectFiveRegionsInBoundsAndNonOverlapping(regions, box)
  })

  it('puts hero at the top, spanning the full width', () => {
    expect(regions.hero.y).toBe(box.y)
    expect(regions.hero.x).toBe(box.x)
    expect(regions.hero.width).toBe(box.width)
  })
})

describe('horizontalBand', () => {
  const box = { x: 0, y: 0, width: 1920, height: 250 }
  const regions = horizontalBand(box)

  it('returns 5 in-bounds, non-overlapping regions', () => {
    expectFiveRegionsInBoundsAndNonOverlapping(regions, box)
  })

  it('puts hero on the left, spanning the full height', () => {
    expect(regions.hero.height).toBe(box.height)
    expect(regions.hero.x).toBeGreaterThan(box.x)
    expect(regions.hero.x).toBeLessThan(box.x + box.width / 2)
  })

  it('stacks primary above secondary in the shared middle column, via distribute()', () => {
    const { primary, secondary } = regions

    // same column, so same x and width
    expect(primary.x).toBe(secondary.x)
    expect(primary.width).toBe(secondary.width)

    // primary sits above secondary and they don't overlap
    expect(primary.y).toBeLessThan(secondary.y)
    expect(primary.y + primary.height).toBeLessThanOrEqual(secondary.y)

    // both stay inside the column top to bottom
    expect(primary.y).toBeGreaterThanOrEqual(box.y)
    expect(secondary.y + secondary.height).toBeLessThanOrEqual(box.y + box.height)
  })
})

describe('grid2x2', () => {
  const box = { x: 0, y: 0, width: 1080, height: 1080 }
  const regions = grid2x2(box)

  it('returns 5 in-bounds, non-overlapping regions', () => {
    expectFiveRegionsInBoundsAndNonOverlapping(regions, box)
  })

  it('puts hero top-left, spanning neither the full width nor the full height', () => {
    expect(regions.hero.x).toBe(box.x)
    expect(regions.hero.y).toBe(box.y)
    expect(regions.hero.width).toBeLessThan(box.width)
    expect(regions.hero.height).toBeLessThan(box.height)
  })
})
