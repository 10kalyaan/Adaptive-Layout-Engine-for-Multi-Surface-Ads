// Phase 2 - give each element the region for its role

import type { AdElement } from '../spec'
import type { Rect, Region } from './strategies'

/** Gives each element the rect for its role, keyed by id. */
export function assignRegions(
  elements: AdElement[],
  regions: Record<Region, Rect>,
): Record<string, Rect> {
  const assigned: Record<string, Rect> = {}

  for (const element of elements) {
    const rect = regions[element.role as Region]
    if (!rect) {
      throw new Error(
        `assignRegions: no region for element '${element.id}' with role '${element.role}'`,
      )
    }
    // TODO handle two elements sharing one region, see the flex pass
    assigned[element.id] = rect
  }

  return assigned
}
