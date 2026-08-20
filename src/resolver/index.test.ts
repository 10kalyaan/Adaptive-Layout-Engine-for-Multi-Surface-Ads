import { describe, expect, it } from 'vitest'
import { myAd } from '../spec'
import type { SurfaceProfile } from '../surfaces'
import { surfaces } from '../surfaces'
import { unseenSurface } from '../surfaces.unseen'
import { fits } from './checks'
import { resolve } from './index'
import { normalize } from './normalize'

describe('resolve() produces valid layouts', () => {
  const requiredSurfaceNames = [
    'mobilePortrait',
    'mobileLandscape',
    'broadcastLowerThird',
    'squareKiosk',
    'compactBanner',
  ] as const

  for (const name of requiredSurfaceNames) {
    it(`fits on ${name} (${surfaces[name].width}x${surfaces[name].height})`, () => {
      const surface = surfaces[name]
      const { rects } = resolve(myAd, surface)
      const box = normalize(surface)

      expect(fits(rects, box), `expected ${name} (${surface.width}x${surface.height}) to fit`).toBe(true)
    })
  }

  // a bunch of width/height pairs i picked by hand, not the real surfaces.ts
  // ones, with minTapTarget or minTextSize turned on here and there, just to
  // push the pipeline past the 5 known surfaces. fixed numbers on purpose,
  // not Math.random(), so if one of these breaks it breaks the same way
  // every single time and isn't just a flaky one-off
  const randomSurfaces: { width: number; height: number; minTapTarget?: boolean; minTextSize?: boolean }[] = [
    { width: 100, height: 100 },
    { width: 150, height: 600 },
    { width: 2000, height: 100 },
    { width: 800, height: 800, minTapTarget: true },
    { width: 1200, height: 300, minTextSize: true },
    { width: 300, height: 1200 },
    { width: 500, height: 500, minTapTarget: true },
    { width: 2000, height: 2000 },
    { width: 100, height: 2000 },
    { width: 640, height: 360 },
    { width: 360, height: 640, minTapTarget: true },
    { width: 1920, height: 1080, minTextSize: true },
    { width: 1080, height: 1920 },
    { width: 750, height: 1334 },
    { width: 1334, height: 750, minTapTarget: true },
    { width: 200, height: 200 },
    { width: 1600, height: 900, minTextSize: true },
    { width: 900, height: 1600 },
    { width: 1000, height: 1000, minTapTarget: true },
    { width: 250, height: 250 },
    { width: 1750, height: 500 },
    { width: 500, height: 1750, minTapTarget: true },
    { width: 333, height: 777 },
    { width: 777, height: 333, minTextSize: true },
    { width: 150, height: 150 },
  ]

  randomSurfaces.forEach((entry, i) => {
    const label = `${entry.width}x${entry.height}`

    it(`fits on random surface ${i + 1}: ${label}`, () => {
      const surface: SurfaceProfile = {
        name: `random-${label}`,
        width: entry.width,
        height: entry.height,
        safeArea: { top: 0, bottom: 0, left: 0, right: 0 },
        ...(entry.minTapTarget ? { minTapTarget: 44 } : {}),
        ...(entry.minTextSize ? { minTextSize: 24 } : {}),
      }

      const { rects } = resolve(myAd, surface)
      const box = normalize(surface)

      expect(fits(rects, box), `expected random surface ${label} to fit`).toBe(true)
    })
  })

  it(`fits on the unseen surface too (${unseenSurface.width}x${unseenSurface.height})`, () => {
    const { rects } = resolve(myAd, unseenSurface)
    const box = normalize(unseenSurface)

    expect(
      fits(rects, box),
      `expected the unseen surface (${unseenSurface.width}x${unseenSurface.height}) to fit`,
    ).toBe(true)
  })
})
