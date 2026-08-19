// Phase 1 - pick a layout based on the box shape

import type { FlexItem } from './distribute'
import { distribute } from './distribute'
import type { UsableBox } from './normalize'
import { sizePrefs } from './prefs'

export type Region = 'hero' | 'primary' | 'secondary' | 'action' | 'branding'
export type Rect = { x: number; y: number; width: number; height: number }
export type Strategy = (box: UsableBox, activeRoles?: Region[]) => Record<Region, Rect>

const allRoles: Region[] = ['hero', 'primary', 'secondary', 'action', 'branding']
const gap = 8
const bandGap = 12
const gridGap = 12

/**
 * Keeps only the roles still in play. If none were dropped the shares come
 * back as they were. If some were, the rest scale up so they still add to 1.
 * Same ratios, just filling the whole box instead of leaving a hole.
 */
function activeShares<T extends string>(order: [T, number][], isActive: (key: T) => boolean): [T, number][] {
  const present = order.filter(([key]) => isActive(key))
  if (present.length === order.length) return present

  const sum = present.reduce((total, [, share]) => total + share, 0)
  return present.map(([key, share]): [T, number] => [key, share / sum])
}

const verticalOrder: [Region, number][] = [
  ['hero', 0.4],
  ['primary', 0.15],
  ['secondary', 0.1],
  ['action', 0.15],
  ['branding', 0.1],
]

/** Stacks the regions top to bottom, each one full width. */
export const verticalStack: Strategy = (box, activeRoles = allRoles) => {
  const order = activeShares(verticalOrder, (role) => activeRoles.includes(role))

  const regions = {} as Record<Region, Rect>
  let y = box.y

  for (const [role, share] of order) {
    const height = box.height * share
    regions[role] = { x: box.x, y, width: box.width, height }
    y += height + gap
  }

  return regions
}

type BandColumn = 'branding' | 'hero' | 'middle' | 'action'
const bandOrder: [BandColumn, number][] = [
  ['branding', 0.08],
  ['hero', 0.2],
  ['middle', 0.45], // primary sits above secondary in here
  ['action', 0.22],
]

/**
 * Left to right, for wide surfaces like a TV lower third. branding, hero, a
 * shared middle column, then action. The last one in a row takes whatever
 * space is left so nothing is wasted at the edge.
 */
export const horizontalBand: Strategy = (box, activeRoles = allRoles) => {
  const hasPrimary = activeRoles.includes('primary')
  const hasSecondary = activeRoles.includes('secondary')

  const columns = activeShares(bandOrder, (key) =>
    key === 'middle' ? hasPrimary || hasSecondary : activeRoles.includes(key),
  )

  const regions = {} as Record<Region, Rect>
  let x = box.x

  columns.forEach(([key, share], i) => {
    const isLast = i === columns.length - 1
    const width = isLast ? box.x + box.width - x : box.width * share

    if (key === 'middle') {
      const items: FlexItem[] = []
      if (hasPrimary) {
        items.push({ id: 'primary', basis: sizePrefs.primary.ideal, min: sizePrefs.primary.min, max: sizePrefs.primary.max, grow: 1 })
      }
      if (hasSecondary) {
        items.push({ id: 'secondary', basis: sizePrefs.secondary.ideal, min: sizePrefs.secondary.min, max: sizePrefs.secondary.max, grow: 1 })
      }

      const gaps = items.length - 1 // no gap if only one of the pair is left, one gap if both are
      const sizes = distribute(box.height - gaps * bandGap, items)

      let rowY = box.y
      for (const item of items) {
        const height = sizes[item.id]!
        regions[item.id as Region] = { x, y: rowY, width, height }
        rowY += height + bandGap
      }
    } else {
      regions[key] = { x, y: box.y, width, height: box.height }
    }

    x += width + bandGap
  })

  return regions
}

type GridRow = 'top' | 'bottom' | 'branding'
const gridRowOrder: [GridRow, number][] = [
  ['top', 0.55],
  ['bottom', 0.3],
  ['branding', 0.15],
]
const gridTopOrder: [Region, number][] = [
  ['hero', 0.6],
  ['primary', 0.4],
]
const gridBottomOrder: [Region, number][] = [
  ['secondary', 0.5],
  ['action', 0.5],
]

/**
 * Two rows, for square-ish surfaces like a kiosk. hero next to primary on top,
 * secondary next to action below, branding as a strip along the bottom. Same
 * last one takes what's left rule as horizontalBand, on rows and columns both.
 */
export const grid2x2: Strategy = (box, activeRoles = allRoles) => {
  const hasHero = activeRoles.includes('hero')
  const hasPrimary = activeRoles.includes('primary')
  const hasSecondary = activeRoles.includes('secondary')
  const hasAction = activeRoles.includes('action')

  const rows = activeShares(gridRowOrder, (key) => {
    if (key === 'top') return hasHero || hasPrimary
    if (key === 'bottom') return hasSecondary || hasAction
    return activeRoles.includes(key)
  })

  const regions = {} as Record<Region, Rect>
  let y = box.y

  rows.forEach(([row, rowShare], i) => {
    const isLastRow = i === rows.length - 1
    const height = isLastRow ? box.y + box.height - y : box.height * rowShare

    if (row === 'branding') {
      regions.branding = { x: box.x, y, width: box.width, height }
    } else {
      const pairOrder = row === 'top' ? gridTopOrder : gridBottomOrder
      const columns = activeShares(pairOrder, (role) => activeRoles.includes(role))
      let x = box.x

      columns.forEach(([role, colShare], j) => {
        const isLastCol = j === columns.length - 1
        const width = isLastCol ? box.x + box.width - x : box.width * colShare
        regions[role] = { x, y, width, height }
        x += width + gridGap
      })
    }

    y += height + gridGap
  })

  return regions
}

/** Name of a strategy, for logs only. Not used for layout. */
export function nameOfStrategy(strategy: Strategy): string {
  if (strategy === verticalStack) return 'verticalStack'
  if (strategy === horizontalBand) return 'horizontalBand'
  if (strategy === grid2x2) return 'grid2x2'
  return 'unknown'
}

/** Picks a layout from the box shape. */
export function pickStrategy(box: UsableBox): Strategy {
  if (box.width <= 0 || box.height <= 0) {
    // normalize() already stops this happening, just being safe
    throw new Error('pickStrategy: box has no usable space, width and height must both be > 0')
  }

  const ratio = box.width / box.height
  if (ratio > 2.5) return horizontalBand
  if (ratio < 0.85) return verticalStack
  return grid2x2
}
