/** The colour each widget is drawn in, from the first letter of its code: R01 red, G01 green, B01 blue. */
const COLOURS: Record<string, string> = {
  R: 'text-widget-red',
  G: 'text-widget-green',
  B: 'text-widget-blue',
}

export function widgetColour(code: string): string {
  return COLOURS[code.charAt(0)] ?? 'text-muted'
}
