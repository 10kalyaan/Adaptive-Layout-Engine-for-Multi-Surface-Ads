// Per element rules, run after sizing has clamped things.
// SafeArea isn't here, normalize.ts handles that. NoOverlap isn't here either,
// it looks at the whole layout at once so it lives in validate.ts.

import type { AdElement } from '../spec'
import type { SurfaceProfile } from '../surfaces'
import type { Rect } from './strategies'

export type Constraint = {
  name: string
  /** True if the rect is already fine. */
  check(rect: Rect, element: AdElement, surface: SurfaceProfile): boolean
  /** Fixes the rect when check() says no. */
  enforce(rect: Rect, element: AdElement, surface: SurfaceProfile): Rect
}

export const minTapTarget: Constraint = {
  name: 'minTapTarget',
  check: (rect, element, surface) =>
    element.role !== 'action' || !surface.minTapTarget || rect.height >= surface.minTapTarget,
  enforce: (rect, element, surface) =>
    element.role === 'action' && surface.minTapTarget
      ? { ...rect, height: Math.max(rect.height, surface.minTapTarget) }
      : rect,
}

export const minTextSize: Constraint = {
  name: 'minTextSize',
  check: (rect, element, surface) =>
    element.type !== 'text' || !surface.minTextSize || rect.height >= surface.minTextSize,
  enforce: (rect, element, surface) =>
    element.type === 'text' && surface.minTextSize
      ? { ...rect, height: Math.max(rect.height, surface.minTextSize) }
      : rect,
}

export const constraints: Constraint[] = [minTapTarget, minTextSize]

/** Runs each constraint in order and fixes the ones that fail. */
export function applyConstraints(
  rect: Rect,
  element: AdElement,
  surface: SurfaceProfile,
  list: Constraint[] = constraints,
): Rect {
  let result = rect

  for (const constraint of list) {
    if (!constraint.check(result, element, surface)) {
      result = constraint.enforce(result, element, surface)
    }
  }

  return result
}
