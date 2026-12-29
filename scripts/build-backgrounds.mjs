// Renders backgrounds/<theme>.mp4 and .webp from the panel's own scene, as a seamless loop.
// Needs Google Chrome, ffmpeg and cwebp. Run `npm run backgrounds [theme ...]`.
// `npm run art` renders the plugin's icon and cover and the app icons instead, and
// `npm run screenshots` the pictures for the listing.
// `--check` only tests that the loop closes, without rendering the video again.
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const SECONDS = 12, FPS = 20, WIDTH = 1920, HEIGHT = 1080
const args = process.argv.slice(2), checkOnly = args.includes('--check'), art = args.includes('art')
const named = args.filter((arg) => arg !== '--check'), themes = named.length ? named : ['water', 'flame', 'wisteria']
const read = (path) => readFileSync(join(root, path), 'utf8')

/**
 * A colour table that lets the picture run at full strength behind text: any colour too bright to
 * read over is brought down just far enough, and darker ones are lifted a little.
 */
function readableTable(theme) {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const light = (c) => c.reduce((sum, v, i) => sum + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), 0)
  const app = JSON.parse(read(`themes/${theme}.json`)).tokens, { terminal } = JSON.parse(read(`terminal/${theme}.json`))
  const pairs = [
    ...['--foreground', '--muted-foreground'].map((name) => [app['--background'], app[name]]),
    ...['foreground', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan'].map((name) => [terminal.background, terminal[name]])
  ].map(([back, text]) => [rgb(back), light(rgb(text))])
  // Orca paints the theme's colour over the picture at 80%.
  const reads = (c) => pairs.every(([back, text]) => (text + 0.05) / (light(back.map((v, i) => 0.8 * v + 0.2 * c[i])) + 0.05) >= 4.7)
  const lines = ['LUT_3D_SIZE 33']
  for (let b = 0; b < 33; b++) for (let g = 0; g < 33; g++) for (let r = 0; r < 33; r++) {
    const c = [r / 32, g / 32, b / 32], lift = 1.25
    let low = 0, high = 4
    for (let i = 0; i < 18; i++) { const mid = (low + high) / 2; if (reads(c.map((v) => Math.min(1, v * mid)))) low = mid; else high = mid }
    const scale = (lift ** -5 + low ** -5) ** -0.2
    lines.push(c.map((v) => Math.min(1, v * scale).toFixed(5)).join(' '))
  }
  return lines.join('\n')
}

/** The wide scenery without the swordsman: he lives in the sidebar and the full-size tab. */
const page = (theme) => {
  const html = read('panel/index.html')
  return `${html.slice(0, html.indexOf('<main>')).replace('<script type="module" src="./panel.js"></script>', '')}
<style>
  #figure, #behind, #front { display: none; } #petals { position: absolute; } * { transition: none !important; }
  .cloud { animation-duration: 6s !important; } @keyframes drift { from { transform: translateX(-5px); } to { transform: translateX(5px); } }
</style>
<canvas id="petals"></canvas>
<script type="module">
import { createScene } from '/panel/scene.js'
const scene = createScene(document, window)
scene.setOutfit('${theme}')
scene.setMood('night')
scene.dispose()
let seed = 11
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const canvas = document.getElementById('petals'), c = canvas.getContext('2d'), TAU = Math.PI * 2
canvas.width = ${WIDTH}; canvas.height = ${HEIGHT}
const flame = '${theme}' === 'flame'
const colours = { water: ['#c3b6ee', '#e3dafb', '#a596df'], flame: ['#f0813a', '#d9502c', '#f5a94a'], wisteria: ['#fdf3ff', '#ffffff', '#ecd2f7'] }['${theme}']
const petals = Array.from({ length: flame ? 44 : 78 }, (_, i) => ({ x: rand() * 2150 - 250, start: rand(), falls: rand() > .7 ? 2 : 1, r: flame ? 10 + rand() * 11 : 4 + rand() * 5, a: rand() * TAU, spin: rand() > .5 ? 1 : -1, colour: colours[i % 3] }))
const embers = Array.from({ length: flame ? 90 : 0 }, () => ({ x: rand() * 1980 - 60, start: rand(), climbs: rand() > .6 ? 2 : 1, r: 1.4 + rand() * 2.8, a: rand() * TAU, top: 250 + rand() * 650 }))
// A maple leaf, one unit from its heart to its tip.
const half = [[0, -1], [.16, -.62], [.36, -.72], [.32, -.42], [.86, -.52], [.74, -.3], [.98, -.12], [.5, .1], [.56, .36], [.1, .3]]
const leaf = new Path2D('M' + [...half, ...half.map(([x, y]) => [-x, y]).reverse()].map((p) => p.join(' ')).join('L') + 'ZM-.04 .2L.04 .2L.07 .85L-.02 .85Z')
window.paintAt = (t) => {
  for (const animation of document.getAnimations()) { animation.pause(); animation.currentTime = t * 1000 }
  const turn = (t / ${SECONDS}) % 1
  c.clearRect(0, 0, ${WIDTH}, ${HEIGHT})
  for (const e of embers) {
    const climb = (e.start + turn * e.climbs) % 1
    c.globalAlpha = Math.min(1, climb * 8, (1 - climb) * 2) * (.6 + .4 * Math.sin(turn * TAU * 12 + e.a))
    c.fillStyle = climb > .55 ? '#ff6a2c' : '#ffc45e'
    c.beginPath(); c.arc(e.x + climb * 90 + Math.sin(turn * TAU * 2 + e.a) * 18, 1090 - climb * e.top, e.r, 0, TAU); c.fill()
  }
  for (const p of petals) {
    const fall = (p.start + turn * p.falls) % 1, sway = Math.sin(turn * TAU * 3 + p.a), tilt = .35 + .55 * Math.abs(Math.sin(turn * TAU * 2 + p.a))
    c.globalAlpha = Math.min(1, fall * 8, (1 - fall) * 8) * .95
    c.fillStyle = p.colour
    c.save()
    c.translate(p.x + fall * 260 + sway * 18, fall * 1100 - 20)
    c.rotate(p.a + turn * TAU * p.spin)
    if (flame) { c.scale(p.r, p.r * tilt); c.fill(leaf) }
    else { c.beginPath(); c.ellipse(0, 0, p.r * 1.5, p.r * tilt * .9, 0, 0, TAU); c.fill() }
    c.restore()
  }
}
window.paintAt(0); window.ready = true
</script></body></html>`
}

/** The panel itself with sample agents, for the plugin's cover and icons. */
const live = () => read('panel/index.html').replace('<script type="module"', `<script>
const N = Date.now(), samples = {
  work: [['working', 'Fix login redirect', 40], ['working', 'Write tests', 130], ['done', 'Review pull request', 60]],
  need: [['waiting', 'Write tests', 130], ['working', 'Fix login redirect', 40], ['done', 'Review pull request', 260]],
  done: [['done', 'Fix login redirect', 40], ['done', 'Review pull request', 260], ['done', 'Write tests', 500]]
}
const list = () => samples[window.sample ?? 'work'].map(([state, title, ago]) => ({ state, title, stateStartedAt: N - ago * 1000 }))
window.orca = { host: { has: () => true, call: async () => ({ agents: list() }) }, on: (_, run) => { (window.refresh ??= []).push(run); return { dispose() {} } } }
</script><script type="module"`)

function connect(url) {
  const socket = new WebSocket(url), waiting = new Map()
  let id = 0
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data), call = waiting.get(message.id)
    if (!call) return
    waiting.delete(message.id)
    if (message.error) call.reject(new Error(message.error.message)); else call.resolve(message.result)
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  return new Promise((resolve) => { socket.onopen = () => resolve({ send, close: () => socket.close() }) })
}

const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://x').pathname
  const [type, body] = path === '/live' ? ['text/html; charset=utf-8', live()]
    : themes.includes(path.slice(1)) ? ['text/html; charset=utf-8', page(path.slice(1))]
    : /^\/panel\/[a-z]+\.(js|css)$/.test(path) ? [path.endsWith('.js') ? 'text/javascript' : 'text/css', read(path.slice(1))] : ['text/plain', '']
  response.writeHead(200, { 'content-type': type }).end(String(body).replace('./panel.css', '/panel/panel.css').replace('./panel.js', '/panel/panel.js'))
}).listen(0, '127.0.0.1')
await once(server, 'listening')
const profile = mkdtempSync(join(tmpdir(), 'ronin-tide-'))
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
const port = await new Promise((resolve) => {
  let text = ''
  chrome.stderr.on('data', (data) => { const found = /127\.0\.0\.1:(\d+)\//.exec(text += data); if (found) resolve(found[1]) })
})

async function open(path, width, height, scale = 1) {
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json()
  const tab = await connect(target.webSocketDebuggerUrl)
  const run = async (expression) => {
    const { result, exceptionDetails } = await tab.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  await tab.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false })
  await tab.send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${path}` })
  return { tab, run }
}

async function render(theme) {
  const { tab, run } = await open(theme, WIDTH, HEIGHT)
  const shoot = async (time, format) => {
    await run(`paintAt(${time})`)
    const { data } = await tab.send('Page.captureScreenshot', format === 'png' ? { format } : { format, quality: 96 })
    return Buffer.from(data, 'base64')
  }
  for (let i = 0; !(await run('window.ready === true')); i++) {
    if (i > 100) throw new Error(`${theme}: the page did not start`)
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  if (!checkOnly) {
    // Wisteria is a light theme and is dimmed in its theme file instead.
    const tone = theme === 'wisteria' ? 'null' : 'lut3d=table.cube'
    if (tone !== 'null') { mkdirSync(join(profile, theme)); writeFileSync(join(profile, theme, 'table.cube'), readableTable(theme)) }
    const cwd = tone === 'null' ? profile : join(profile, theme)
    const still = join(profile, `${theme}.png`)
    writeFileSync(still, await shoot(0, 'png'))
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', still, '-vf', tone, `${still}.toned.png`], { cwd })
    execFileSync('cwebp', ['-quiet', '-q', '88', `${still}.toned.png`, '-o', join(root, `backgrounds/${theme}.webp`)])
    const ffmpeg = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', `${tone},format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', join(root, `backgrounds/${theme}.mp4`)], { cwd, stdio: ['pipe', 'inherit', 'inherit'] })
    const ended = once(ffmpeg, 'close')
    for (let frame = 0; frame < SECONDS * FPS; frame++)
      if (!ffmpeg.stdin.write(await shoot(frame / FPS, 'jpeg'))) await once(ffmpeg.stdin, 'drain')
    ffmpeg.stdin.end()
    const [code] = await ended
    if (code) throw new Error(`ffmpeg failed for ${theme}`)
  }
  // The frame after the last must be the first again, or the loop would jump.
  const [first, wrapped] = [await shoot(0, 'png'), await shoot(SECONDS, 'png')]
  console.log(`${theme}: loop ${first.equals(wrapped) ? 'closes exactly' : `differs (${first.length} and ${wrapped.length} bytes)`}`)
  tab.close()
}

/** A small orca worn on his shoulder like a family crest: the app icon's quiet nod to Orca. */
const CREST = `<g opacity=".92" transform="translate(116 155) rotate(-6) scale(.08)">
  <path fill="#fff" d="M8 62C18 40 50 22 88 19Q104 4 122-14Q118 8 124 24C152 31 172 48 183 66Q198 56 217 60Q208 72 196 79Q200 96 190 112Q178 98 175 80C160 66 140 58 118 58C108 59 98 61 89 64Q92 84 84 100Q64 88 61 70C52 74 44 75.500 36 76C22 77 10 72 8 62z"/>
  <ellipse cx="47" cy="45" rx="12" ry="6" transform="rotate(-24 47 45)" fill="#8d79c6"/></g>`

/** His portrait against the moon, square, and the whole scene at 16:10 for the plugin page. */
/** Listing screenshots, from the panel with sample agents, so nobody's own work is in them. */
async function drawScreenshots() {
  mkdirSync(join(root, 'screenshots'), { recursive: true })
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const shoot = async (outfit, sample, width, height, scale) => {
    const { tab, run } = await open('live', width, height, 1)
    await wait(600)
    await run(`window.sample = '${sample}'; window.refresh.forEach((run) => run()); document.documentElement.style.setProperty('--orca-background', '${{ water: '#101c38', flame: '#211a19', wisteria: '#f5f1fa' }[outfit]}'); document.head.insertAdjacentHTML('beforeend', '<style>* { transition: none !important }</style>')`)
    await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await run(`import('/panel/panel.js').then(() => document.querySelector('[value=auto]').dispatchEvent(new Event('change', { bubbles: true })))`)
    await wait(1200)
    const file = join(profile, `${outfit}-${sample}-${width}.png`)
    writeFileSync(file, Buffer.from((await tab.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height, scale } })).data, 'base64'))
    tab.close()
    return file
  }
  const save = (file, name) => execFileSync('cwebp', ['-quiet', '-q', '90', file, '-o', join(root, `screenshots/${name}.webp`)])
  const [flame, wisteria, ...sidebars] = await Promise.all([
    shoot('flame', 'need', 1600, 1000, 1), shoot('wisteria', 'done', 1600, 1000, 1),
    ...['water', 'flame', 'wisteria'].map((outfit) => shoot(outfit, 'work', 420, 880, 1))
  ])
  const row = join(profile, 'row.png')
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...sidebars.flatMap((file) => ['-i', file]), '-filter_complex',
    'color=0xd9d2ea:s=1600x1000[b];[b][0]overlay=85:60[c];[c][1]overlay=590:60[d];[d][2]overlay=1095:60', '-frames:v', '1', row])
  save(flame, 'flame-scene'); save(wisteria, 'wisteria-scene'); save(row, 'sidebar')
}

async function drawArt() {
  mkdirSync(join(root, 'assets'), { recursive: true })
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const backgrounds = JSON.stringify({ water: '#101c38', flame: '#211a19', wisteria: '#f5f1fa' })
  await Promise.all(['water', 'flame', 'wisteria'].map(async (outfit) => {
    const { tab, run } = await open('live', 1600, 1000, 2)
    await wait(600)
    await run(`document.documentElement.style.setProperty('--orca-background', ${backgrounds}['${outfit}']); document.head.insertAdjacentHTML('beforeend', '<style>* { transition: none !important }</style>')`)
    // With reduced motion the scene paints one finished picture, water and all.
    await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await run(`import('/panel/panel.js').then(() => document.querySelector('[value=auto]').dispatchEvent(new Event('change', { bubbles: true })))`)
    await wait(1200)
    const shoot = async (clip) => Buffer.from((await tab.send('Page.captureScreenshot', { format: 'png', clip })).data, 'base64')
    if (outfit === 'water') {
      const cover = join(profile, 'cover.png')
      writeFileSync(cover, await shoot({ x: 0, y: 0, width: 1600, height: 1000, scale: 0.5 }))
      execFileSync('cwebp', ['-quiet', '-q', '90', cover, '-o', join(root, 'assets/cover.webp')])
    }
    await run(`document.head.insertAdjacentHTML('beforeend', '<style>main, #front, #behind, .wisteria, .cloud, #stars { display: none !important } #land #moon { transform: translate(34px, 139px) scale(.86) }</style>')`)
    const icon = { x: 789, y: 263, width: 340, height: 340, scale: 1024 / 680 }
    writeFileSync(join(root, `assets/app-icon-${outfit}.png`), await shoot(icon))
    if (outfit === 'wisteria') {
      await run(`document.getElementById('figure').insertAdjacentHTML('beforeend', ${JSON.stringify(CREST)})`)
      writeFileSync(join(root, 'assets/app-icon-wisteria-orca.png'), await shoot(icon))
    }
    tab.close()
  }))
  execFileSync('cwebp', ['-quiet', '-q', '92', '-resize', '256', '256', join(root, 'assets/app-icon-water.png'), '-o', join(root, 'assets/icon.webp')])
}

try {
  mkdirSync(join(root, 'backgrounds'), { recursive: true })
  await (args.includes('screenshots') ? drawScreenshots() : art ? drawArt() : Promise.all(themes.map(render)))
} finally {
  const gone = once(chrome, 'close')
  chrome.kill()
  await gone
  server.close()
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
}
