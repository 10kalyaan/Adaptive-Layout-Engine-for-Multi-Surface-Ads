// The surfaces an ad can land on, and their types.

/** How much to keep clear on each edge. Notches, home bars, TV overscan. */
export interface SafeArea {
  top: number
  bottom: number
  left: number
  right: number
}

export interface SurfaceProfile {
  width: number
  height: number
  /** All zeros when there's nothing in the way. */
  safeArea: SafeArea
  /** Smallest tappable size in px. Touch screens only. */
  minTapTarget?: number
  /** Smallest readable text size in px. For screens you view from far away. */
  minTextSize?: number
  viewingDistance?: 'near' | 'far'
  touchOnly?: boolean
  /** Label shown in the picker UI. */
  name: string
}

export const surfaces = {
  mobilePortrait: {
    width: 320,
    height: 480,
    // notch up top, home bar at the bottom
    safeArea: { top: 40, bottom: 20, left: 0, right: 0 },
    minTapTarget: 44,
    touchOnly: true,
    name: 'Mobile Portrait',
  },
  mobileLandscape: {
    width: 480,
    height: 320,
    // turned sideways, so the notch is on the side now
    safeArea: { top: 0, bottom: 20, left: 40, right: 40 },
    minTapTarget: 44,
    touchOnly: true,
    name: 'Mobile Landscape',
  },
  broadcastLowerThird: {
    width: 1920,
    height: 250,
    safeArea: { top: 0, bottom: 0, left: 0, right: 0 },
    viewingDistance: 'far',
    minTextSize: 32,
    name: 'Broadcast Lower Third',
  },
  squareKiosk: {
    width: 1080,
    height: 1080,
    safeArea: { top: 0, bottom: 0, left: 0, right: 0 },
    minTapTarget: 60,
    touchOnly: true,
    name: 'Square Kiosk',
  },
  compactBanner: {
    width: 300,
    height: 140,
    safeArea: { top: 0, bottom: 0, left: 0, right: 0 },
    minTapTarget: 44,
    touchOnly: true,
    // really tight. all 5 elements can't fit here, so this is the one that
    // exercises the drop logic in Phase 4
    name: 'Compact Banner',
  },
} satisfies Record<string, SurfaceProfile>
