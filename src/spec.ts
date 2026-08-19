// The ad content and its types.

/** What an element is for. The resolver turns this into a region. */
export type AdElementRole = 'branding' | 'primary' | 'hero' | 'secondary' | 'action'

interface AdElementBase {
  /** Unique id inside one ad. */
  id: string
  /** Role, used to pick a region later. */
  role: AdElementRole
  /** How important it is, 1 is the most. degrade() drops the big numbers first. */
  priority: number
}

export interface TextElement extends AdElementBase {
  type: 'text'
  content: string
}

export interface ImageElement extends AdElementBase {
  type: 'image'
  src: string
}

export interface ButtonElement extends AdElementBase {
  type: 'button'
  content: string
}

/** Any one element in an ad. */
export type AdElement = TextElement | ImageElement | ButtonElement

export interface AdSpec {
  elements: AdElement[]
  /**
   * Just for looks. The renderer paints this behind everything.
   * The resolver never reads it.
   */
  background: string
}

/** Hands the object straight back. Only here for autocomplete and type checks. */
export function defineAd(spec: AdSpec): AdSpec {
  return spec
}

export const myAd = defineAd({
  elements: [
    {
      id: 'logo',
      type: 'text',
      role: 'branding',
      priority: 3,
      // made up brand name. shows as bold spaced out caps
      content: 'STRIDE',
    },
    {
      id: 'headline',
      type: 'text',
      role: 'primary',
      priority: 1,
      content: 'CHASE THE LIGHT',
    },
    {
      id: 'hero',
      type: 'image',
      role: 'hero',
      priority: 1,
      // a real photo of a shoe against a sunset, not a cutout on a flat
      // background. so the renderer should use object-fit contain, not cover,
      // or the sky and the shoe get cropped badly on wide or short surfaces
      src: '/shoe.jpg',
    },
    {
      id: 'price',
      type: 'text',
      role: 'secondary',
      priority: 2,
      content: '₹8,999',
    },
    {
      id: 'cta',
      type: 'button',
      role: 'action',
      priority: 2,
      content: 'Shop Now',
    },
  ],
  // dark warm backdrop, sits well with the sunset photo. looks only, the
  // resolver never reads this
  background: 'linear-gradient(180deg, #1a1410, #0a0806)',
})
