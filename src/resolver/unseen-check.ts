// Does myAd resolve on a surface the resolver code has never seen?
// unseenSurface lives in surfaces.unseen.ts and isn't wired into the app
// anywhere. This file only reads it.

import { myAd } from '../spec'
import { unseenSurface } from '../surfaces.unseen'
import { resolve } from './index'

console.log(`=== ${unseenSurface.name} (unseen surface) ===`)

try {
  const { rects, trace } = resolve(myAd, unseenSurface)

  console.log('resolve() succeeded, validate() passed\n')

  console.log('trace:')
  for (const entry of trace) {
    console.log(`  - ${entry.message}`)
  }

  console.log('\nrects:')
  console.table(
    Object.entries(rects).map(([id, rect]) => ({
      id,
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    })),
  )
} catch (error) {
  console.log('resolve() threw:\n')
  console.log(error instanceof Error ? error.stack ?? error.message : error)
}
