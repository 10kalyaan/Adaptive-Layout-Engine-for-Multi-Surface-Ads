import { describe, expect, it } from 'vitest'
import { myAd } from '../spec'
import { surfaces } from '../surfaces'
import { overlaps, roundRects } from './checks'
import { resolve } from './index'

describe('roundRects', () => {
  it('rounds x/y/width/height to whole pixels, based on the edges not each field alone', () => {
    const rects = {
      a: { x: 1.4, y: 2.5, width: 482.4000000000001, height: 90.6 },
    }

    const rounded = roundRects(rects)

    // right edge is round(1.4 + 482.4) = round(483.8) = 484, so width ends up
    // 484 - 1 = 483, not just round(482.4) = 482. same deal for height.
    // that's the whole point of rounding edges instead of fields
    expect(rounded.a).toEqual({ x: 1, y: 3, width: 483, height: 90 })
  })

  it('fixes the 250x250 bug: a rect whose true bottom edge sits right on 250.0 no longer overshoots the box', () => {
    // real numbers from 'logo' on the 250x250 random surface that used to
    // fail. y + height landed right on 250.0, which is in bounds, but
    // rounding y and height separately both rounded up and pushed it to 251
    const rects = {
      logo: { x: 0, y: 236.5, width: 250, height: 13.5 },
    }

    const rounded = roundRects(rects)

    expect(rounded.logo!.y + rounded.logo!.height).toBeLessThanOrEqual(250)
  })

  it('keeps two rects that truly touch still touching, not overlapping, after rounding', () => {
    // a's real right edge and b's real left edge are both exactly 50.0
    const rects = {
      a: { x: 0.5, y: 0, width: 49.5, height: 10 },
      b: { x: 50, y: 0, width: 10, height: 10 },
    }

    const rounded = roundRects(rects)

    expect(rounded.a!.x + rounded.a!.width).toBe(rounded.b!.x)
    expect(overlaps(rounded.a!, rounded.b!)).toBe(false)
  })

  it("validate() still passes after rounding on a surface that used to carry fractional values (Broadcast Lower Third's cta)", () => {
    // resolve() already rounds and validates on its own, so this call would
    // have thrown if it were broken. this width used to be 482.4000000000001
    const { rects } = resolve(myAd, surfaces.broadcastLowerThird)

    const cta = rects.cta!
    expect(Number.isInteger(cta.width)).toBe(true)
    expect(cta.width).toBe(482)
  })
})
