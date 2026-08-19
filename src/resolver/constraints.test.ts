import { describe, expect, it } from 'vitest'
import type { AdElement } from '../spec'
import { myAd } from '../spec'
import { surfaces } from '../surfaces'
import { applyConstraints, minTapTarget, minTextSize } from './constraints'
import type { Rect } from './strategies'

const cta = myAd.elements.find((e) => e.id === 'cta')! // action role, button type
const headline = myAd.elements.find((e) => e.id === 'headline')! // primary role, text type

function rect(height: number): Rect {
  return { x: 0, y: 0, width: 200, height }
}

describe('minTapTarget', () => {
  it('check is false when a cta rect is under the surface floor', () => {
    // squareKiosk.minTapTarget is 60
    expect(minTapTarget.check(rect(40), cta, surfaces.squareKiosk)).toBe(false)
  })

  it('check is true once the rect meets the floor', () => {
    expect(minTapTarget.check(rect(60), cta, surfaces.squareKiosk)).toBe(true)
    expect(minTapTarget.check(rect(80), cta, surfaces.squareKiosk)).toBe(true)
  })

  it('check is true for non-action elements regardless of height', () => {
    expect(minTapTarget.check(rect(1), headline, surfaces.squareKiosk)).toBe(true)
  })

  it('enforce raises height to exactly the surface floor when under', () => {
    const result = minTapTarget.enforce(rect(40), cta, surfaces.squareKiosk)
    expect(result.height).toBe(60)
  })
})

describe('minTextSize', () => {
  it('check is false when a text rect is under the surface floor', () => {
    // broadcastLowerThird.minTextSize is 32
    expect(minTextSize.check(rect(20), headline, surfaces.broadcastLowerThird)).toBe(false)
  })

  it('check is true once the rect meets the floor', () => {
    expect(minTextSize.check(rect(32), headline, surfaces.broadcastLowerThird)).toBe(true)
    expect(minTextSize.check(rect(40), headline, surfaces.broadcastLowerThird)).toBe(true)
  })

  it('check is true for non-text elements regardless of height', () => {
    const image = { ...cta, type: 'image', id: 'not-text' } as unknown as AdElement
    expect(minTextSize.check(rect(1), image, surfaces.broadcastLowerThird)).toBe(true)
  })

  it('enforce raises height to exactly the surface floor when under', () => {
    const result = minTextSize.enforce(rect(20), headline, surfaces.broadcastLowerThird)
    expect(result.height).toBe(32)
  })
})

describe('applyConstraints', () => {
  it('a rect that fails both constraints ends up passing both', () => {
    // action role with text type is a real combo, role and type are separate
    // fields. so both constraints really do apply to this one element
    const both: AdElement = {
      id: 'both-test',
      type: 'text',
      role: 'action',
      priority: 1,
      content: 'x',
    }
    const surface = { ...surfaces.squareKiosk, minTapTarget: 50, minTextSize: 32 }
    const failing = rect(10) // under both floors

    const result = applyConstraints(failing, both, surface)

    expect(result.height).toBe(50) // the larger of the two floors wins
    for (const constraint of [minTapTarget, minTextSize]) {
      expect(constraint.check(result, both, surface)).toBe(true)
    }
  })

  it('leaves a rect untouched when it already satisfies every constraint', () => {
    const passing = rect(60)
    const result = applyConstraints(passing, cta, surfaces.squareKiosk)
    expect(result).toEqual(passing)
  })
})
