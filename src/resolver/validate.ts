// Phase 5 - final overlap and bounds check

import { findOutOfBounds, findOverlap, inBounds, noOverlaps } from './checks'
import type { UsableBox } from './normalize'
import type { Rect } from './strategies'

/**
 * Throws if anything overlaps or spills out, and says which one. Just a safety
 * net. degrade() already makes sure the layout fits, so this should never fire.
 */
export function validate(rects: Record<string, Rect>, box: UsableBox): void {
  if (!noOverlaps(rects)) {
    const [idA, idB] = findOverlap(rects)!
    throw new Error(`validate: '${idA}' and '${idB}' overlap`)
  }

  if (!inBounds(rects, box)) {
    const id = findOutOfBounds(rects, box)!
    throw new Error(`validate: '${id}' is out of bounds`)
  }
}
