// canvas version of the same renderer. same props as ResolvedAd, just paints
// different pixels. proves the resolver output doesn't care how it gets drawn

import type { JSX } from 'react'
import { useEffect, useRef } from 'react'
import type { AdSpec } from './spec'
import type { Rect } from './resolver/strategies'
import type { SurfaceProfile } from './surfaces'

/** pulls the hex colors out of a gradient string and builds a real canvas gradient. falls back to a flat color if that fails */
function backgroundStyle(
  ctx: CanvasRenderingContext2D,
  background: string,
  height: number,
): string | CanvasGradient {
  const hexColors = background.match(/#[0-9a-fA-F]{3,8}/g)
  if (!hexColors || hexColors.length === 0) return '#000'
  if (hexColors.length === 1) return hexColors[0]!

  try {
    const gradient = ctx.createLinearGradient(0, 0, 0, height)
    gradient.addColorStop(0, hexColors[0]!)
    gradient.addColorStop(1, hexColors[1]!)
    return gradient
  } catch {
    return hexColors[0]!
  }
}

/** draws an image inside a rect, scaled to fit without cropping, centered. same idea as object-fit contain */
function drawImageContained(ctx: CanvasRenderingContext2D, img: HTMLImageElement, rect: Rect) {
  const scale = Math.min(rect.width / img.width, rect.height / img.height)
  const width = img.width * scale
  const height = img.height * scale
  const x = rect.x + (rect.width - width) / 2
  const y = rect.y + (rect.height - height) / 2
  ctx.drawImage(img, x, y, width, height)
}

/** basic word wrap. adds one word at a time, starts a new line once the next word would go past maxWidth. assumes ctx.font is already set */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let currentLine = ''

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word
    if (currentLine && ctx.measureText(candidate).width > maxWidth) {
      lines.push(currentLine)
      currentLine = word
    } else {
      currentLine = candidate
    }
  }

  if (currentLine) lines.push(currentLine)

  return lines
}

export function ResolvedAdCanvas({
  ad,
  rects,
  surface,
}: {
  ad: AdSpec
  rects: Record<string, Rect>
  surface: SurfaceProfile
}): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, surface.width, surface.height)
    ctx.fillStyle = backgroundStyle(ctx, ad.background, surface.height)
    ctx.fillRect(0, 0, surface.width, surface.height)

    for (const element of ad.elements) {
      const rect = rects[element.id]
      // no rect means degrade() dropped this one, same deal as the DOM renderer
      if (!rect) continue

      if (element.type === 'image') {
        const img = new Image()
        // image loads async, so just redraw it once it's actually ready
        img.onload = () => drawImageContained(ctx, img, rect)
        img.src = element.src
        continue
      }

      if (element.type === 'button') {
        ctx.fillStyle = '#1b57c4'
        ctx.fillRect(rect.x, rect.y, rect.width, rect.height)

        ctx.fillStyle = '#fff'
        const buttonSize = Math.floor(rect.height * 0.4)
        ctx.font = `${buttonSize}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'

        // wraps onto more lines if it needs to, same as the DOM version does,
        // and it's fine if it draws past rect.height, we don't clip it
        const buttonLineHeight = buttonSize * 1.2
        const buttonLines = wrapText(ctx, element.content, rect.width)
        buttonLines.forEach((line, i) => {
          ctx.fillText(line, rect.x + rect.width / 2, rect.y + i * buttonLineHeight)
        })
        continue
      }

      // text. branding gets bold, same idea as font-weight in the DOM version
      const isBranding = element.role === 'branding'
      const size = Math.floor(rect.height * 0.6)
      ctx.fillStyle = '#fff'
      ctx.font = isBranding ? `bold ${size}px sans-serif` : `${size}px sans-serif`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'top'

      const lineHeight = size * 1.2
      const lines = wrapText(ctx, element.content, rect.width)
      lines.forEach((line, i) => {
        ctx.fillText(line, rect.x, rect.y + i * lineHeight)
      })
    }
  }, [ad, rects, surface])

  return (
    <canvas
      ref={canvasRef}
      width={surface.width}
      height={surface.height}
      style={{ width: surface.width, height: surface.height }}
    />
  )
}
