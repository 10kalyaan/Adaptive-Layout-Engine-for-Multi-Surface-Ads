// Runs myAd on every surface and prints the numbers, the checks and the trace.

import { myAd } from '../spec'
import { surfaces } from '../surfaces'
import { inBounds, noOverlaps } from './checks'
import { resolve } from './index'
import { normalize } from './normalize'
import type { Rect } from './strategies'

function logTable(rects: Record<string, Rect>) {
  console.table(
    Object.entries(rects).map(([id, rect]) => ({
      id,
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    })),
  )
}

for (const surface of Object.values(surfaces)) {
  console.log(`\n=== ${surface.name} ===`)

  const { rects, trace } = resolve(myAd, surface)
  logTable(rects)

  // box.x and box.y aren't always 0, normalize() moves the origin by the safe
  // area. resolve() already checks all this inside, this is a second look from
  // the outside at what it handed back.
  const box = normalize(surface)
  console.log(noOverlaps(rects) ? 'no overlaps' : 'has overlaps')
  console.log(inBounds(rects, box) ? 'in bounds' : 'out of bounds')

  console.log('trace:')
  for (const entry of trace) {
    console.log(`  - ${entry.message}`)
  }
}
