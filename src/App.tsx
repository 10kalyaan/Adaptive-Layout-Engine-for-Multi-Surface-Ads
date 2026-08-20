// just demo wiring here. calls resolve() and gives the result to whatever
// renderer is picked. no layout decisions happen in this file

import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import { myAd } from './spec'
import { resolve } from './resolver'
import { surfaces } from './surfaces'
import { ResolvedAd } from './render-dom'
import { ResolvedAdCanvas } from './render-canvas'

type SurfaceKey = keyof typeof surfaces

function pickerButtonStyle(active: boolean): CSSProperties {
  return {
    padding: '8px 12px',
    border: '1px solid #444',
    borderRadius: 4,
    background: active ? '#1b57c4' : '#222',
    color: '#fff',
    cursor: 'pointer',
    fontSize: 14,
    textAlign: 'left',
  }
}

function App() {
  const [selectedSurface, setSelectedSurface] = useState<SurfaceKey>('mobilePortrait')
  const [renderer, setRenderer] = useState<'dom' | 'canvas'>('dom')

  // cheap to run so no need to cache it, just call it every render
  const surface = surfaces[selectedSurface]
  const { rects, trace } = resolve(myAd, surface)

  // this holds how much width we actually have to show the ad in. we start
  // it at Infinity so before we've measured anything, scale just comes out
  // to 1 naturally, no flash of a tiny box on first paint
  const panelRef = useRef<HTMLDivElement>(null)
  const [availableWidth, setAvailableWidth] = useState(Infinity)

  useEffect(() => {
    function measure() {
      if (panelRef.current) {
        setAvailableWidth(panelRef.current.clientWidth)
      }
    }

    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  // shrink the ad down to fit if it's too wide for the panel. never grow it
  const scale = Math.min(1, availableWidth / surface.width)

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, padding: 24, fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: 260 }}>
        <div>
          <h2 style={{ fontSize: 14, margin: '0 0 8px' }}>Surface</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {Object.entries(surfaces).map(([key, profile]) => (
              <button
                key={key}
                style={pickerButtonStyle(key === selectedSurface)}
                onClick={() => setSelectedSurface(key as SurfaceKey)}
              >
                {profile.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 style={{ fontSize: 14, margin: '0 0 8px' }}>Renderer</h2>
          <div style={{ display: 'flex', gap: 6 }}>
            <button style={pickerButtonStyle(renderer === 'dom')} onClick={() => setRenderer('dom')}>
              DOM
            </button>
            <button style={pickerButtonStyle(renderer === 'canvas')} onClick={() => setRenderer('canvas')}>
              Canvas
            </button>
          </div>
        </div>

        <div>
          <h2 style={{ fontSize: 14, margin: '0 0 8px' }}>Trace</h2>
          <div
            style={{
              fontFamily: 'monospace',
              fontSize: 12,
              background: '#111',
              color: '#ddd',
              padding: 12,
              borderRadius: 4,
              lineHeight: 1.6,
            }}
          >
            {trace.map((entry, i) => (
              <div key={i}>{entry.message}</div>
            ))}
          </div>
        </div>
      </div>

      {/* flex: 1 + minWidth: 0 so this panel's width comes from the page
          layout, not from whatever's inside it. that's what makes clientWidth
          here actually mean "space we have available", not "space the ad
          currently takes up" */}
      <div ref={panelRef} style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            width: surface.width * scale,
            height: surface.height * scale,
            overflow: 'hidden',
            transition: 'width 0.3s ease, height 0.3s ease',
          }}
        >
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              width: surface.width,
              height: surface.height,
              transition: 'transform 0.3s ease',
            }}
          >
            {renderer === 'dom' ? (
              <ResolvedAd ad={myAd} rects={rects} surface={surface} />
            ) : (
              <ResolvedAdCanvas ad={myAd} rects={rects} surface={surface} />
            )}
          </div>
        </div>

        {scale < 1 && (
          <p style={{ fontSize: 12, color: '#888', marginTop: 8 }}>
            Shown at {Math.round(scale * 100)}% — actual size {surface.width}×{surface.height}
          </p>
        )}
      </div>
    </div>
  )
}

export default App
