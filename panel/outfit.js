// Which outfit goes with Orca's current theme, told by its background colour.

/** The `--background` of each theme in themes/; a test keeps the two in step. */
export const BACKGROUNDS = { water: '#101c38', flame: '#211a19', wisteria: '#f5f1fa' }

function channels(colour) {
  const hex = /^#([0-9a-f]{6})/i.exec(colour.trim())
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16))
  const rgb = /^rgba?\(([^)]+)\)/i.exec(colour.trim())
  return rgb ? rgb[1].split(/[\s,/]+/).slice(0, 3).map(Number) : null
}

/** Any other theme gets Water, the outfit the panel is named for. */
export function outfitFor(background) {
  const found = channels(background ?? '')
  if (!found) return 'water'
  const match = Object.entries(BACKGROUNDS).find(([, own]) =>
    channels(own).every((value, i) => Math.abs(value - found[i]) <= 2))
  return match ? match[0] : 'water'
}
