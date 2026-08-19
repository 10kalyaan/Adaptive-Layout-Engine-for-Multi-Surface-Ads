// Phase 4 - shrink, then drop, until it fits

import type { AdElement } from '../spec'
import type { SurfaceProfile } from '../surfaces'
import { fits } from './checks'
import { applyConstraints } from './constraints'
import type { UsableBox } from './normalize'
import { sizePrefs } from './prefs'
import { assignRegions } from './regions'
import { sizeAll } from './sizing'
import type { Rect, Region, Strategy } from './strategies'

export type DegradeResult = {
  rects: Record<string, Rect> // only the ones that survived
  dropped: string[] // ids we removed, in the order we removed them
}

function uniqueRoles(elements: AdElement[]): Region[] {
  return [...new Set(elements.map((element) => element.role))]
}

/** Least important first. A higher priority number means less important. */
function lowestPriorityFirst(elements: AdElement[]): AdElement[] {
  return [...elements].sort((a, b) => b.priority - a.priority)
}

/**
 * Runs once. Shrinks every priority > 1 element down to its floor, which is
 * the bigger of the role min and any constraint floor. Only touches height.
 */
function shrinkLowPriority(
  active: AdElement[],
  sized: Record<string, Rect>,
  surface: SurfaceProfile,
): Record<string, Rect> {
  const result = { ...sized }
  const candidates = lowestPriorityFirst(active.filter((element) => element.priority > 1))

  for (const element of candidates) {
    const rect = result[element.id]
    if (!rect) continue

    const roleMin = sizePrefs[element.role].min
    // trick - feed it a height of 0. applyConstraints only raises height when a
    // constraint applies, so whatever comes back is the floor (or 0 if none apply)
    const constraintFloor = applyConstraints({ ...rect, height: 0 }, element, surface).height
    const floor = Math.max(roleMin, constraintFloor)

    if (rect.height > floor) {
      result[element.id] = { ...rect, height: floor }
    }
  }

  return result
}

/**
 * Lays the elements out. If they don't fit, shrinks the low priority ones once,
 * then drops them one at a time and lays out again after each drop.
 */
export function degrade(
  elements: AdElement[],
  box: UsableBox,
  surface: SurfaceProfile,
  strategy: Strategy,
): DegradeResult {
  let active = [...elements]
  const dropped: string[] = []
  let shrinkAttempted = false

  while (true) {
    const activeRoles = uniqueRoles(active)
    const regions = strategy(box, activeRoles)
    const assigned = assignRegions(active, regions)
    let sized = sizeAll(active, assigned, surface)

    if (fits(sized, box)) {
      return { rects: sized, dropped }
    }

    if (!shrinkAttempted) {
      shrinkAttempted = true
      sized = shrinkLowPriority(active, sized, surface)
      if (fits(sized, box)) {
        return { rects: sized, dropped }
      }
    }

    const toDrop = lowestPriorityFirst(active.filter((element) => element.priority > 1))[0]

    if (!toDrop) {
      throw new Error(
        `layout cannot fit — even priority-1 elements do not fit on this surface (${surface.width}x${surface.height})`,
      )
    }

    active = active.filter((element) => element.id !== toDrop.id)
    dropped.push(toDrop.id)
  }
}
