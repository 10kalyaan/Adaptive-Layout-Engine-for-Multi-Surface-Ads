import { describe, expect, it } from 'vitest'
import { myAd } from '../spec'
import type { SurfaceProfile } from '../surfaces'
import { surfaces } from '../surfaces'
import { fits } from './checks'
import { degrade } from './degrade'
import { normalize } from './normalize'
import { pickStrategy } from './strategies'

describe('degrade', () => {
  it("happy path: all 5 of myAd's elements fit on mobilePortrait, nothing dropped", () => {
    const box = normalize(surfaces.mobilePortrait)
    const strategy = pickStrategy(box)

    const result = degrade(myAd.elements, box, surfaces.mobilePortrait, strategy)

    expect(result.dropped).toEqual([])
    expect(Object.keys(result.rects).sort()).toEqual(
      ['logo', 'headline', 'hero', 'price', 'cta'].sort(),
    )
    expect(fits(result.rects, box)).toBe(true)
  })

  it('cramped path: compactBanner drops elements, keeps the layout valid', () => {
    const box = normalize(surfaces.compactBanner)
    const strategy = pickStrategy(box)

    const result = degrade(myAd.elements, box, surfaces.compactBanner, strategy)

    expect(Object.keys(result.rects).length).toBeLessThan(5)
    expect(result.dropped.length).toBeGreaterThan(0)
    expect(fits(result.rects, box)).toBe(true)

    // never drops a priority 1 element while a bigger number is still around
    const byId = Object.fromEntries(myAd.elements.map((element) => [element.id, element]))
    for (const id of result.dropped) {
      expect(byId[id]!.priority).toBeGreaterThan(1)
    }
  })

  it('drops branding (priority 3) before secondary or action (priority 2)', () => {
    const box = normalize(surfaces.compactBanner)
    const strategy = pickStrategy(box)

    const result = degrade(myAd.elements, box, surfaces.compactBanner, strategy)

    // logo is the only priority 3 one. price and cta are both priority 2
    expect(result.dropped).toContain('logo')
    const brandingIndex = result.dropped.indexOf('logo')
    const priority2Indices = result.dropped
      .filter((id) => id === 'price' || id === 'cta')
      .map((id) => result.dropped.indexOf(id))

    for (const index of priority2Indices) {
      expect(brandingIndex).toBeLessThan(index)
    }
  })

  it('throws when even the priority-1 elements cannot fit', () => {
    const tinySurface: SurfaceProfile = {
      name: 'impossibly tiny',
      width: 20,
      height: 20,
      safeArea: { top: 0, bottom: 0, left: 0, right: 0 },
    }
    const box = normalize(tinySurface)
    const strategy = pickStrategy(box)
    const priorityOneOnly = myAd.elements.filter((element) => element.priority === 1)

    expect(() => degrade(priorityOneOnly, box, tinySurface, strategy)).toThrow(
      'layout cannot fit — even priority-1 elements do not fit on this surface',
    )
  })
})
