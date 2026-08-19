import { describe, expect, it } from 'vitest'
import { myAd } from '../spec'
import { surfaces } from '../surfaces'
import { roundRects } from './checks'
import { resolve } from './index'

describe('roundRects', () => {
  it('rounds x/y/width/height to the nearest whole pixel', () => {
    const rects = {
      a: { x: 1.4, y: 2.5, width: 482.4000000000001, height: 90.6 },
    }

    const rounded = roundRects(rects)

    expect(rounded.a).toEqual({ x: 1, y: 3, width: 482, height: 91 })
  })

  it("validate() still passes after rounding on a surface that used to carry fractional values (Broadcast Lower Third's cta)", () => {
    // resolve() rounds and validates inside, so this call would have thrown
    // already if it broke. this width used to print as 482.4000000000001
    const { rects } = resolve(myAd, surfaces.broadcastLowerThird)

    const cta = rects.cta!
    expect(Number.isInteger(cta.width)).toBe(true)
    expect(cta.width).toBe(482)
  })
})
