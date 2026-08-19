// Shared overlap and bounds checks. Used by degrade, validate, the tests and
// the checkpoint script.

import type { UsableBox } from './normalize'
import type { Rect } from './strategies'

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
}

/** First overlapping pair of ids, or null if nothing overlaps. */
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

/** First rect that spills out of the box or has a negative size, or null if all fit. */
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

/** True if nothing overlaps. */
export function noOverlaps(rects: Record<string, Rect>): boolean {
  return findOverlap(rects) === null
}

/** True if every rect sits inside the box and has a real size. */
export function inBounds(rects: Record<string, Rect>, box: UsableBox): boolean {
  return findOutOfBounds(rects, box) === null
}

/** True if nothing overlaps and everything is in bounds. */
export function fits(rects: Record<string, Rect>, box: UsableBox): boolean {
  return noOverlaps(rects) && inBounds(rects, box)
}

/** Rounds every rect to whole pixels. */
export function roundRects(rects: Record<string, Rect>): Record<string, Rect> {
  const rounded: Record<string, Rect> = {}

  for (const [id, rect] of Object.entries(rects)) {
    rounded[id] = {
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    }
  }

  return rounded
}
