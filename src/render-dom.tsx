// turns the resolved numbers into real DOM
// just puts stuff where resolve() says. no layout logic in here

import type { JSX } from 'react'
import type { AdElement, AdSpec } from './spec'
import type { Rect } from './resolver/strategies'
import type { SurfaceProfile } from './surfaces'

/** the actual content for one element, fills its wrapper */
function renderContent(element: AdElement, rect: Rect) {
  if (element.type === 'image') {
    return (
      <img
        src={element.src}
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
      />
    )
  }

  if (element.type === 'button') {
    return (
      <button
        style={{
          width: '100%',
          height: '100%',
          background: '#1b57c4',
          color: '#fff',
          border: 'none',
          borderRadius: 4,
          fontSize: Math.floor(rect.height * 0.4),
          cursor: 'pointer',
        }}
      >
        {element.content}
      </button>
    )
  }

  // text. branding gets the bold spaced out caps look spec.ts wants
  const isBranding = element.role === 'branding'
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        color: '#fff',
        fontSize: Math.floor(rect.height * 0.6),
        fontWeight: isBranding ? 700 : 400,
        letterSpacing: isBranding ? '0.12em' : 'normal',
        textTransform: isBranding ? 'uppercase' : 'none',
      }}
    >
      {element.content}
    </div>
  )
}

export function ResolvedAd({
  ad,
  rects,
  surface,
}: {
  ad: AdSpec
  rects: Record<string, Rect>
  surface: SurfaceProfile
}): JSX.Element {
  return (
    <div
      style={{
        position: 'relative',
        width: surface.width,
        height: surface.height,
        background: ad.background,
        overflow: 'hidden',
      }}
    >
      {ad.elements.map((element) => {
        const rect = rects[element.id]
        // no rect means degrade() dropped this one. just skip it, no placeholder box
        if (!rect) return null

        return (
          <div
            key={element.id}
            style={{
              position: 'absolute',
              left: rect.x,
              top: rect.y,
              width: rect.width,
              height: rect.height,
              // slides into its new spot smoothly instead of just jumping there
              transition: 'left 0.3s ease, top 0.3s ease, width 0.3s ease, height 0.3s ease',
            }}
          >
            {renderContent(element, rect)}
          </div>
        )
      })}
    </div>
  )
}
