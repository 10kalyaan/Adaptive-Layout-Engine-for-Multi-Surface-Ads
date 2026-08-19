// Phase 3 - work out how big each element actually is

import type { AdElement } from '../spec'
import type { SurfaceProfile } from '../surfaces'
import { applyConstraints } from './constraints'
import { sizePrefs } from './prefs'
import type { Rect } from './strategies'

/** Height comes from the role prefs, the region and any floors. Width fills the region. */
export function sizeElement(element: AdElement, region: Rect, surface: SurfaceProfile): Rect {
  const prefs = sizePrefs[element.role]

  let height = prefs.ideal
  height = Math.min(Math.max(height, prefs.min), prefs.max)
  height = Math.min(height, region.height) // never bigger than the region it's in

  const rect: Rect = { x: region.x, y: region.y, width: region.width, height }
  return applyConstraints(rect, element, surface)
}

/** Sizes every element in its region, keyed by id. Overflow is Phase 4's job. */
export function sizeAll(
  elements: AdElement[],
  assigned: Record<string, Rect>,
  surface: SurfaceProfile,
): Record<string, Rect> {
  const sized: Record<string, Rect> = {}

  for (const element of elements) {
    const region = assigned[element.id]
    if (!region) {
      throw new Error(`sizeAll: no assigned region for element '${element.id}'`)
    }
    sized[element.id] = sizeElement(element, region, surface)
  }

  return sized
}
