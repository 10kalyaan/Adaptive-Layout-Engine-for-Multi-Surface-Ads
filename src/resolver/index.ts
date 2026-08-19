// The main resolve() entry point.

import type { AdSpec } from '../spec'
import type { SurfaceProfile } from '../surfaces'
import { roundRects } from './checks'
import { degrade } from './degrade'
import { normalize } from './normalize'
import { nameOfStrategy, pickStrategy } from './strategies'
import type { Rect } from './strategies'
import { buildTrace } from './trace'
import type { TraceEntry } from './trace'
import { validate } from './validate'

export type ResolveResult = {
  rects: Record<string, Rect>
  trace: TraceEntry[]
}

/** Runs an ad through the whole pipeline for one surface. */
export function resolve(ad: AdSpec, surface: SurfaceProfile): ResolveResult {
  const box = normalize(surface)
  const strategy = pickStrategy(box)
  const { rects, dropped } = degrade(ad.elements, box, surface, strategy)

  // round here, before validating, so validate() checks the exact numbers the
  // renderer gets and not something that might round into an overlap after
  const rounded = roundRects(rects)

  // safety net. degrade() already makes sure it fits, so this shouldn't fire
  validate(rounded, box)

  const trace = buildTrace(nameOfStrategy(strategy), dropped, surface, ad.elements)

  return { rects: rounded, trace }
}
