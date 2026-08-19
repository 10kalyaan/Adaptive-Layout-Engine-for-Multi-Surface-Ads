import { describe, expect, it } from 'vitest'
import type { SurfaceProfile } from '../surfaces'
import { surfaces } from '../surfaces'
import { normalize } from './normalize'

describe('normalize', () => {
  it('normalizes mobilePortrait (safeArea top 40 bottom 20 left 0 right 0)', () => {
    // width 320 - 0 - 0 = 320, height 480 - 40 - 20 = 420
    expect(normalize(surfaces.mobilePortrait)).toEqual({
      x: 0,
      y: 40,
      width: 320,
      height: 420,
    })
  })

  it('normalizes mobileLandscape (safeArea top 0 bottom 20 left 40 right 40)', () => {
    // width 480 - 40 - 40 = 400, height 320 - 0 - 20 = 300
    expect(normalize(surfaces.mobileLandscape)).toEqual({
      x: 40,
      y: 0,
      width: 400,
      height: 300,
    })
  })

  it('normalizes broadcastLowerThird (safeArea all zero)', () => {
    // width 1920 - 0 - 0 = 1920, height 250 - 0 - 0 = 250
    expect(normalize(surfaces.broadcastLowerThird)).toEqual({
      x: 0,
      y: 0,
      width: 1920,
      height: 250,
    })
  })

  it('normalizes squareKiosk (safeArea all zero)', () => {
    // width 1080 - 0 - 0 = 1080, height 1080 - 0 - 0 = 1080
    expect(normalize(surfaces.squareKiosk)).toEqual({
      x: 0,
      y: 0,
      width: 1080,
      height: 1080,
    })
  })

  it('returns the box unchanged for an all-zero safeArea', () => {
    const surface: SurfaceProfile = {
      name: 'unchanged-test',
      width: 640,
      height: 360,
      safeArea: { top: 0, bottom: 0, left: 0, right: 0 },
    }

    expect(normalize(surface)).toEqual({
      x: 0,
      y: 0,
      width: 640,
      height: 360,
    })
  })

  it('throws when safe area insets consume the entire width/height', () => {
    const surface: SurfaceProfile = {
      name: 'impossible-surface',
      width: 100,
      height: 100,
      safeArea: { top: 60, bottom: 60, left: 0, right: 0 },
    }

    expect(() => normalize(surface)).toThrow(
      "normalize: surface 'impossible-surface' has no usable space after safe area insets — width/height would be <= 0",
    )
  })
})
