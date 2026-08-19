import { describe, expect, it } from 'vitest'
import type { AdElement } from '../spec'
import { surfaces } from '../surfaces'
import { buildTrace } from './trace'

const fakeElements: AdElement[] = [
  { id: 'logo', type: 'text', role: 'branding', priority: 3, content: 'x' },
  { id: 'headline', type: 'text', role: 'primary', priority: 1, content: 'x' },
  { id: 'hero', type: 'image', role: 'hero', priority: 1, src: '/x.jpg' },
  { id: 'price', type: 'text', role: 'secondary', priority: 2, content: 'x' },
  { id: 'cta', type: 'button', role: 'action', priority: 2, content: 'x' },
]

describe('buildTrace', () => {
  it('includes the strategy-picked entry plus one entry per dropped element (with its priority), in order', () => {
    const trace = buildTrace('grid2x2', ['logo', 'price', 'cta'], surfaces.compactBanner, fakeElements)

    expect(trace).toHaveLength(4)
    expect(trace[0]!.message).toContain('picked grid2x2 for Compact Banner')
    expect(trace[1]!.message).toContain('dropped logo (priority 3)')
    expect(trace[2]!.message).toContain('dropped price (priority 2)')
    expect(trace[3]!.message).toContain('dropped cta (priority 2)')
  })

  it('includes the "all elements fit" entry when nothing was dropped', () => {
    const trace = buildTrace('verticalStack', [], surfaces.mobilePortrait, fakeElements)

    expect(trace).toHaveLength(2)
    expect(trace[0]!.message).toContain('picked verticalStack for Mobile Portrait')
    expect(trace[1]!.message).toContain('all elements fit')
  })
})
