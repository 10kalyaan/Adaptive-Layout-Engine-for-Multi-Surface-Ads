// Size prefs per role. Used by sizing.ts and by the flex pass in strategies.ts.

import type { Region } from './strategies'

// rough starting points in px. tune these once we can see it rendered
export const sizePrefs: Record<Region, { min: number; ideal: number; max: number }> = {
  hero: { min: 80, ideal: 200, max: 400 },
  primary: { min: 24, ideal: 40, max: 64 },
  secondary: { min: 16, ideal: 24, max: 36 },
  action: { min: 36, ideal: 44, max: 56 },
  branding: { min: 16, ideal: 28, max: 48 },
}
