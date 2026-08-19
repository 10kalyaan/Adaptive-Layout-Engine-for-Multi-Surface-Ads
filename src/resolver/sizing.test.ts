import { describe, expect, it } from 'vitest'
import { myAd } from '../spec'
import { surfaces } from '../surfaces'
import { normalize } from './normalize'
import { assignRegions } from './regions'
import type { Region } from './strategies'
import { verticalStack } from './strategies'
import { sizeAll, sizeElement } from './sizing'

// copy of sizePrefs from prefs.ts. kept here on purpose so the test checks
// what we agreed on, not whatever the code happens to say
const bounds: Record<Region, { min: number; max: number }> = {
  hero: { min: 80, max: 400 },
  primary: { min: 24, max: 64 },
  secondary: { min: 16, max: 36 },
  action: { min: 36, max: 56 },
  branding: { min: 16, max: 48 },
}

describe('sizeAll', () => {
  it("sizes myAd's elements against verticalStack regions for mobilePortrait, respecting each role's min/max", () => {
    const box = normalize(surfaces.mobilePortrait)
    const regions = verticalStack(box)
    const assigned = assignRegions(myAd.elements, regions)

    const sized = sizeAll(myAd.elements, assigned, surfaces.mobilePortrait)

    for (const element of myAd.elements) {
      const rect = sized[element.id]!
      const { min, max } = bounds[element.role]
      expect(rect.height).toBeGreaterThanOrEqual(min)
      expect(rect.height).toBeLessThanOrEqual(max)
    }
  })
})

describe('sizeElement', () => {
  it('raises the floor to minTapTarget for the action role, even above its own min', () => {
    const box = normalize(surfaces.squareKiosk)
    const regions = verticalStack(box)
    const cta = myAd.elements.find((e) => e.id === 'cta')!

    const rect = sizeElement(cta, regions.action, surfaces.squareKiosk)

    expect(surfaces.squareKiosk.minTapTarget).toBe(60)
    expect(rect.height).toBeGreaterThanOrEqual(60)
  })

  it('raises the floor to minTextSize for text elements, even above its own min', () => {
    // region is well under the ideal (40) and under minTextSize (32) too, so
    // the floor is what's really deciding here
    const smallRegion = { x: 0, y: 0, width: 200, height: 26 }
    const headline = myAd.elements.find((e) => e.id === 'headline')!

    const rect = sizeElement(headline, smallRegion, surfaces.broadcastLowerThird)

    expect(surfaces.broadcastLowerThird.minTextSize).toBe(32)
    expect(rect.height).toBe(32)
  })

  it('lets the region bound win over the role min in a squeeze (known limitation, fixed in Phase 4)', () => {
    // primary's min is 24, but a smaller region still wins. nothing here
    // grows an element past the region it's in
    const tinyRegion = { x: 0, y: 0, width: 200, height: 10 }
    const headline = myAd.elements.find((e) => e.id === 'headline')!

    const rect = sizeElement(headline, tinyRegion, surfaces.mobilePortrait)

    expect(rect.height).toBe(10)
    expect(rect.height).toBeLessThan(bounds.primary.min)
  })
})
