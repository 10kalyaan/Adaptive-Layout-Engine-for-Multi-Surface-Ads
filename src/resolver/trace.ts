// Phase 6 - readable log of what the resolver decided. Just builds strings,
// no logic of its own.

import type { AdElement } from '../spec'
import type { SurfaceProfile } from '../surfaces'

export type TraceEntry = { message: string }

export function buildTrace(
  strategyName: string,
  dropped: string[],
  surface: SurfaceProfile,
  elements: AdElement[],
): TraceEntry[] {
  const ratio = (surface.width / surface.height).toFixed(2)
  const entries: TraceEntry[] = [{ message: `picked ${strategyName} for ${surface.name} (ratio ${ratio})` }]

  if (dropped.length === 0) {
    entries.push({ message: 'all elements fit without degradation' })
  } else {
    for (const id of dropped) {
      const element = elements.find((e) => e.id === id)
      const priority = element ? element.priority : '?'
      entries.push({ message: `dropped ${id} (priority ${priority}) — did not fit after reflow` })
    }
  }

  return entries
}
