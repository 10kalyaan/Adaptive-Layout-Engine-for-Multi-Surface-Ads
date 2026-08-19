// Not imported by App.tsx or any part of the demo. It's only here to test that
// the engine handles a surface it has never seen. Import it in a scratch file
// or a test when you need it, never wire it into the picker UI.

import type { SurfaceProfile } from './surfaces'

/**
 * A QR landing panel you reach by scanning a printed poster. Held close like
 * a phone, but never tapped as part of the ad, the scan already happened.
 */
export const unseenSurface = {
  width: 600,
  height: 1000,
  safeArea: { top: 30, bottom: 30, left: 20, right: 20 },
  viewingDistance: 'near',
  name: 'Print-to-Digital QR Landing Panel',
} satisfies SurfaceProfile
