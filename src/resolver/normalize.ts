// Phase 0 - cut the safe area out of the surface

import type { SurfaceProfile } from '../surfaces'

/** The part of a surface we can actually put content in. */
export type UsableBox = {
  x: number
  y: number
  width: number
  height: number
}

/** Takes the safe area off a surface and gives back the usable box. */
export function normalize(surface: SurfaceProfile): UsableBox {
  const { width, height, safeArea: insets } = surface
  const x = insets.left
  const y = insets.top
  const w = width - insets.left - insets.right
  const h = height - insets.top - insets.bottom

  // everything after this assumes a real box, so stop early if the insets ate it all
  if (w <= 0 || h <= 0) {
    throw new Error(
      `normalize: surface '${surface.name}' has no usable space after safe area insets — width/height would be <= 0`,
    )
  }

  return { x, y, width: w, height: h }
}
