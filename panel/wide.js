// The wide picture: the same land seen from further back, for a full-size tab and the backgrounds.
const NS = 'http://www.w3.org/2000/svg'
export const WIDE = { x: -350, y: 200, width: 960, height: 540 }
/** x, y and width of each cloud. The sidebar's own clouds run off its edges; these float whole. */
const CLOUDS = [[-300, 262, 150], [-120, 330, 120], [-210, 392, 110], [90, 300, 90], [400, 268, 130], [330, 372, 120], [520, 330, 100]]
const RIPPLES = [[572, 62], [584, 84], [597, 48], [611, 96], [626, 58], [643, 110], [662, 70], [684, 124], [708, 84]]

export const isWide = (width, height) => width >= 640 && width > height * 1.05

/** Where the wide picture lands in a window: it fills it, with its foot on the bottom edge. */
export function placeWide(width, height) {
  const unit = Math.max(width / WIDE.width, height / WIDE.height)
  return { unit, left: (width - WIDE.width * unit) / 2, top: height - WIDE.height * unit }
}

/** Adds what the sidebar's narrow picture leaves out. CSS shows it only when the page is wide. */
export function addWideScenery(document, rand) {
  const add = (parent, name, attributes, before = null) => {
    const node = document.createElementNS(NS, name)
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value)
    return parent.insertBefore(node, before)
  }
  const land = document.getElementById('land'), far = land.querySelector('.far')
  const stars = add(document.getElementById('stars'), 'g', { class: 'wideOnly' })
  for (let i = 0; i < 120; i++) add(stars, 'circle', { cx: WIDE.x + rand() * WIDE.width, cy: WIDE.y + rand() * 210, r: 0.3 + rand() * 0.7, opacity: 0.3 + rand() * 0.7 })
  for (const [x, y, w] of CLOUDS) {
    const d = `M${x} ${y}h${w}a8 8 0 0 1 0 16h-${w * 0.35}a6 6 0 0 0 0 12h${w * 0.2}a8 8 0 0 1 0 16h-${w * 0.7}a8 8 0 0 1 0-16h${w * 0.1}a6 6 0 0 0 0-12h-${w * 0.25}a8 8 0 0 1 0-16z`
    add(land, 'path', { class: 'cloud wideOnly', d }, far)
  }
  const water = add(land, 'g', { class: 'wideOnly' })
  for (const [x, y] of [[-300, 6], [260, 10]]) {
    const more = land.querySelector('.glint').cloneNode(true)
    more.setAttribute('transform', `translate(${x} ${y})`)
    water.append(more)
  }
  // Moonlight on the lake.
  RIPPLES.forEach(([y, w], i) => add(water, 'path', { class: 'ripple', d: `M${212 - w / 2} ${y}h${w}`, style: `animation-delay:${-(i % 4) * 0.75}s` }))
  const wisteria = document.getElementById('wisteria'), again = wisteria.cloneNode(true)
  again.id = 'wisteriaRight'
  again.classList.add('wideOnly')
  wisteria.after(again)
}
