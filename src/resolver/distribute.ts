// Small flex helper. Give it some space and a list of items, it gives back a
// size for each. No layout types in here, just numbers in and numbers out.

export type FlexItem = { id: string; basis: number; min: number; max: number; grow: number }

export function distribute(available: number, items: FlexItem[]): Record<string, number> {
  const totalBasis = items.reduce((sum, item) => sum + item.basis, 0)
  const leftover = available - totalBasis

  const sizes: Record<string, number> = {}

  if (leftover >= 0) {
    const totalGrow = items.reduce((sum, item) => sum + item.grow, 0) || 1
    for (const item of items) {
      sizes[item.id] = Math.min(item.max, item.basis + (leftover * item.grow) / totalGrow)
    }
  } else {
    // not enough room. shrink each one toward its min, bigger items give up more
    for (const item of items) {
      sizes[item.id] = Math.max(item.min, item.basis + (leftover * item.basis) / totalBasis)
    }
  }

  return sizes
}
