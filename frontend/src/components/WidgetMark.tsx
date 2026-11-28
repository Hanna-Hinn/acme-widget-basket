import { widgetColour } from '../lib/widgetColour'

// A gear with 8 teeth: the outline alternates between the tooth tips and the root circle.
const GEAR = (() => {
  const teeth = 8
  const points: string[] = []
  for (let i = 0; i < teeth * 4; i++) {
    const angle = (i / (teeth * 4)) * Math.PI * 2
    const radius = i % 4 < 2 ? 46 : 36
    points.push(`${(50 + radius * Math.cos(angle)).toFixed(2)},${(50 + radius * Math.sin(angle)).toFixed(2)}`)
  }
  return points.join(' ')
})()

/** A widget, drawn as a gear in the product's colour. Decorative: the name next to it says what it is. */
export function WidgetMark({ code, className = '' }: { code: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`${widgetColour(code)} ${className}`}>
      <polygon points={GEAR} fill="currentColor" />
      <circle cx="50" cy="50" r="15" className="fill-paper" />
    </svg>
  )
}
