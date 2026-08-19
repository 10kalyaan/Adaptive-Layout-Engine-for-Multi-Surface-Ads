import { describe, expect, it } from 'vitest'
import { myAd } from '../spec'
import { surfaces } from '../surfaces'
import { degrade } from './degrade'
import { normalize } from './normalize'
import { pickStrategy } from './strategies'
import { validate } from './validate'

describe('validate', () => {
  it('passes silently on a known-good result', () => {
    const box = normalize(surfaces.mobilePortrait)
    const strategy = pickStrategy(box)
    const { rects } = degrade(myAd.elements, box, surfaces.mobilePortrait, strategy)

    expect(() => validate(rects, box)).not.toThrow()
  })

  it('throws naming the specific element when one is out of bounds', () => {
    const box = { x: 0, y: 0, width: 100, height: 100 }
    const rects = {
      a: { x: 0, y: 0, width: 50, height: 50 },
      b: { x: 90, y: 90, width: 50, height: 50 }, // spills past the box, no overlap with a
    }

    expect(() => validate(rects, box)).toThrow("'b' is out of bounds")
  })

  it('throws naming the specific pair when two rects overlap', () => {
    const box = { x: 0, y: 0, width: 100, height: 100 }
    const rects = {
      a: { x: 0, y: 0, width: 60, height: 60 },
      b: { x: 30, y: 30, width: 60, height: 60 }, // overlaps a, both otherwise in bounds
    }

    expect(() => validate(rects, box)).toThrow("'a' and 'b' overlap")
  })
})
