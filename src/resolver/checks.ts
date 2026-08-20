// shared overlap and bounds checks. used by degrade, validate, the tests,
// and the checkpoint script

import type { UsableBox } from './normalize'
import type { Rect } from './strategies'

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
}

/** first overlapping pair of ids you find, or null if nothing overlaps */
export function findOverlap(rects: Record<string, Rect>): [string, string] | null {
  const entries = Object.entries(rects)

  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [idA, rectA] = entries[i]!
      const [idB, rectB] = entries[j]!
      if (overlaps(rectA, rectB)) return [idA, idB]
    }
  }

  return null
}

/** first rect that spills out of the box or has a negative size, or null if they all fit */
export function findOutOfBounds(rects: Record<string, Rect>, box: UsableBox): string | null {
  for (const [id, rect] of Object.entries(rects)) {
    const ok =
      rect.width >= 0 &&
      rect.height >= 0 &&
      rect.x >= box.x &&
      rect.y >= box.y &&
      rect.x + rect.width <= box.x + box.width &&
      rect.y + rect.height <= box.y + box.height

    if (!ok) return id
  }

  return null
}

/** true if nothing overlaps */
export function noOverlaps(rects: Record<string, Rect>): boolean {
  return findOverlap(rects) === null
}

/** true if every rect sits inside the box and actually has a size */
export function inBounds(rects: Record<string, Rect>, box: UsableBox): boolean {
  return findOutOfBounds(rects, box) === null
}

/** true if nothing overlaps and everything's in bounds */
export function fits(rects: Record<string, Rect>, box: UsableBox): boolean {
  return noOverlaps(rects) && inBounds(rects, box)
}

/**
 * rounds every rect to whole pixels. rounds the actual edges, not x and
 * width on their own. if you round them separately, an edge sitting right
 * on a .5 can round up twice and land a whole pixel further right than it
 * should. rounding the edge itself means two rects that really touch still
 * touch after rounding, they never end up overlapping
 */
export function roundRects(rects: Record<string, Rect>): Record<string, Rect> {
  const rounded: Record<string, Rect> = {}

  for (const [id, rect] of Object.entries(rects)) {
    const left = Math.round(rect.x)
    const top = Math.round(rect.y)
    const right = Math.round(rect.x + rect.width)
    const bottom = Math.round(rect.y + rect.height)

    rounded[id] = {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    }
  }

  return rounded
}
