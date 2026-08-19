import { describe, expect, it } from 'vitest'
import type { AdElement } from '../spec'
import { myAd } from '../spec'
import { surfaces } from '../surfaces'
import { normalize } from './normalize'
import { assignRegions } from './regions'
import { grid2x2, horizontalBand, verticalStack } from './strategies'

describe('assignRegions', () => {
  it("maps myAd's 5 elements to verticalStack's regions for mobilePortrait", () => {
    const box = normalize(surfaces.mobilePortrait)
    const regions = verticalStack(box)

    const assigned = assignRegions(myAd.elements, regions)

    expect(Object.keys(assigned).sort()).toEqual(
      ['logo', 'headline', 'hero', 'price', 'cta'].sort(),
    )
    for (const element of myAd.elements) {
      expect(assigned[element.id]).toEqual(regions[element.role])
    }
  })

  it("maps myAd's 5 elements to horizontalBand's regions for broadcastLowerThird", () => {
    const box = normalize(surfaces.broadcastLowerThird)
    const regions = horizontalBand(box)

    const assigned = assignRegions(myAd.elements, regions)

    expect(Object.keys(assigned).sort()).toEqual(
      ['logo', 'headline', 'hero', 'price', 'cta'].sort(),
    )
    for (const element of myAd.elements) {
      expect(assigned[element.id]).toEqual(regions[element.role])
    }
  })

  it("maps myAd's 5 elements to grid2x2's regions for squareKiosk", () => {
    const box = normalize(surfaces.squareKiosk)
    const regions = grid2x2(box)

    const assigned = assignRegions(myAd.elements, regions)

    expect(Object.keys(assigned).sort()).toEqual(
      ['logo', 'headline', 'hero', 'price', 'cta'].sort(),
    )
    for (const element of myAd.elements) {
      expect(assigned[element.id]).toEqual(regions[element.role])
    }
  })

  it('throws a clear error for an element whose role has no matching region', () => {
    const box = normalize(surfaces.mobilePortrait)
    const regions = verticalStack(box)

    const rogue = {
      id: 'rogue',
      type: 'text',
      role: 'nonexistent',
      priority: 1,
      content: 'x',
    } as unknown as AdElement

    expect(() => assignRegions([rogue], regions)).toThrow(
      "assignRegions: no region for element 'rogue' with role 'nonexistent'",
    )
  })
})
