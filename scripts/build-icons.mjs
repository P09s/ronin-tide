// Writes icons/*.svg and icons/theme.json. Run `npm run icons` after editing this file.
// Code is a round crest, documents are paper slips, folders carry a wave band.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'

const dir = new URL('../icons/', import.meta.url)
const CREAM = '#fff9ec'
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">${body}</svg>\n`
const line = (d, colour = CREAM, width = 1.4) => `<path fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`
const solid = (d, colour = CREAM) => `<path fill="${colour}" d="${d}"/>`
const crest = (colour, mark) => svg(`<circle cx="8" cy="8" r="7.250" fill="${colour}"/>${mark}`)
const slip = (colour, mark) => svg(`<path fill="${colour}" fill-rule="evenodd" d="M4.500 1h7l1.500 1.500V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2.500zM8 2.150a.85.85 0 1 0 0 1.700a.85.85 0 0 0 0-1.700z"/>${mark}`)
const folder = (colour, mark = '') => svg(`<path fill="${colour}" d="M1 4a1.250 1.250 0 0 1 1.250-1.250h3.400L7.250 4.500h6.500A1.250 1.250 0 0 1 15 5.750v6.500a1.250 1.250 0 0 1-1.250 1.250H2.250A1.250 1.250 0 0 1 1 12.250z"/>${mark || line('M1.600 11q1.600-1.900 3.200 0t3.200 0t3.200 0t3.200 0', CREAM, 1.2)}`)
const folderOpen = (colour, mark = '') => svg(`<path fill="${colour}" opacity=".6" d="M1 4a1.250 1.250 0 0 1 1.250-1.250h3.400L7.250 4.500h5.500A1.250 1.250 0 0 1 14 5.750V8H1z"/><path fill="${colour}" d="M3.100 6.750h11.600a.8.8 0 0 1 .77 1l-1.300 4.850a1.200 1.200 0 0 1-1.160.9H2.100a1.100 1.100 0 0 1-1.060-1.400l1.200-4.650a.9.9 0 0 1 .86-.7z"/>${mark || line('M2.900 11q1.450-1.700 2.900 0t2.900 0t2.900 0t1.900-.7', CREAM, 1.2)}`)

const J = 'M6.700 5.700v3.600q0 1.500-2.300 1.100', S = 'M11.700 6.300Q9 5 9 6.800t1.500 1.300T11.700 9.800T8.900 10.200'
const files = {
  typescript: crest('#3d78c4', line(`M3.900 5.700h3.700M5.750 5.700v4.800${S}`)),
  javascript: crest('#a87a14', line(J + S)),
  react: crest('#1f88a6', '<g fill="none" stroke="#fff9ec" stroke-width="1"><ellipse cx="8" cy="8" rx="5" ry="2"/><ellipse cx="8" cy="8" rx="5" ry="2" transform="rotate(60 8 8)"/><ellipse cx="8" cy="8" rx="5" ry="2" transform="rotate(120 8 8)"/></g><circle cx="8" cy="8" r="1" fill="#fff9ec"/>'),
  python: crest('#4a7fb0', line('M10.500 5Q8 3.200 6.200 5T8 8T9.800 11T5.500 11', CREAM, 1.8)),
  ruby: crest('#c9414b', solid('M5.500 4.500h5L12.800 7L8 12.300L3.200 7z') + line('M3.600 7h8.800M6.400 7L8 11.500L9.600 7', '#c9414b', 0.8)),
  go: crest('#1a8a9e', line('M3 7h2.200M2.600 9.200h2.200') + line('M12.600 6.500a2.700 2.700 0 1 0 .3 2.200h-2.100')),
  rust: crest('#b5623a', '<circle cx="8" cy="8" r="2.700" fill="none" stroke="#fff9ec" stroke-width="1.400"/>' + line('M8 3v1.200M8 11.800V13M3 8h1.200M11.800 8H13M4.500 4.500l.8.8M10.700 10.700l.8.8M11.500 4.500l-.8.8M5.300 10.700l-.8.8')),
  swift: crest('#d2582f', solid('M3.500 4.800Q6 7.400 8.500 8.700Q6.700 6.700 5.700 4.900Q8.300 7.300 10.400 8.500Q10.700 6.300 9.600 4Q12.900 6.500 12.200 9.600Q13.100 10.900 12.700 12.100Q11.900 11.200 10.800 11.500Q6.600 13 3.200 9.300Q5.300 10.500 7.300 10Q5 7.700 3.500 4.800z')),
  java: crest('#b0673a', line('M4.500 7h5.500v2.300q0 2-2 2H6.500q-2 0-2-2zM10 7.700q2.300-.3 2 1.200t-2 1.200M6.200 5.300q-.8-1 .2-2M8.500 5.300q-.8-1 .2-2', CREAM, 1.2)),
  kotlin: crest('#8d62c9', solid('M4.500 4h7L8 7.900L11.700 12H4.500z')),
  c: crest('#5b7aa6', line('M10.800 5.700a3.600 3.600 0 1 0 0 4.600', CREAM, 1.8)),
  php: crest('#7270b8', line('M5.800 12V4.500h2.400a2.300 2.300 0 0 1 0 4.700H5.800', CREAM, 1.7)),
  vue: crest('#2f8f68', line('M3.800 5L8 11.800L12.200 5M6.300 5L8 7.900L9.700 5', CREAM, 1.3)),
  svelte: crest('#d64f2c', line('M10.800 5.500Q9 3.500 7 4.800L5.500 5.800Q4.200 7 5.800 8.200L10.200 7.900Q11.900 9 10.500 10.300L9 11.300Q7 12.400 5.200 10.500', CREAM, 1.5)),
  shell: crest('#4d7f63', line('M4.700 5.500L7.300 8L4.700 10.500M8.600 10.700h2.900')),
  markup: crest('#cc5a35', line('M6 5.200L3.300 8L6 10.800M10 5.200L12.700 8L10 10.800')),
  style: crest('#a355a8', line('M6.700 4L5.700 12M10.300 4L9.300 12M4 6.500h8.300M3.700 9.500H12', CREAM, 1.3)),
  database: crest('#3f7f8f', line('M4.500 5.200v5.600Q4.500 12.200 8 12.200T11.500 10.800V5.200M4.500 8q0 1.400 3.500 1.400T11.500 8', CREAM, 1.2) + '<ellipse cx="8" cy="5.200" rx="3.500" ry="1.400" fill="#fff9ec"/>'),
  graphql: crest('#c4478f', line('M8 3.600L11.800 5.800V10.200L8 12.400L4.200 10.200V5.800zM8 3.600L4.200 10.200H11.800z', CREAM, 1.1)),
  docker: crest('#2f82bd', solid('M5 6.200h1.500v1.500H5zM7 6.200h1.500v1.500H7zM7 4.200h1.500v1.500H7zM9 6.200h1.500v1.500H9z') + line('M3 9h10q-1 3-5 3T3 9z', CREAM, 1.2)),
  git: crest('#cb5438', '<g fill="#fff9ec"><circle cx="5.800" cy="4.800" r="1.400"/><circle cx="5.800" cy="11.200" r="1.400"/><circle cx="10.700" cy="6.500" r="1.400"/></g>' + line('M5.800 5v6M10.700 6.800q0 2.200-4.500 2.400', CREAM, 1.2)),
  package: crest('#a8703c', line('M4 6L8 4L12 6V10.300L8 12.300L4 10.300zM4 6L8 8L12 6M8 8V12.300', CREAM, 1.2)),
  test: crest('#2f8c84', line('M4.700 8.300L7.100 10.700L11.500 5.600', CREAM, 1.8)),

  file: slip('#6f7fa2', line('M5.500 7h5M5.500 9.500h5M5.500 12h3', CREAM, 1.1)),
  document: slip('#5a86b8', line('M5.200 6.500h5.600', CREAM, 1.6) + line('M5.200 9.200h5.600M5.200 11.700h3.600', CREAM, 1.1)),
  json: slip('#a87a14', line('M7 6q-1.400 0-1.400 1.300T4.700 9q.9.400.9 1.700T7 12M9 6q1.400 0 1.400 1.300T11.300 9q-.9.400-.9 1.700T9 12', CREAM, 1.2)),
  config: slip('#7a7f9c', line('M5 7h6M5 11h6', CREAM, 1.2) + '<g fill="#fff9ec"><circle cx="9.300" cy="7" r="1.400"/><circle cx="6.700" cy="11" r="1.400"/></g>'),
  yaml: slip('#a85a72', line('M5 6.500h3M6.500 9h4M6.500 11.500h3.200', CREAM, 1.3)),
  table: slip('#3d8a5c', line('M4.900 6.300h6.200v6H4.900zM4.900 9.300h6.200M8 6.300v6', CREAM, 1.1)),
  pdf: slip('#c24545', line('M5 12Q8 9.500 8 6.200Q8.300 9.800 11 10.800Q8 10 5 12z', CREAM, 1.2)),
  image: slip('#4b8b6a', solid('M4 13L6.800 8.500L8.600 11L9.900 9.600L12 13z') + '<circle cx="10.300" cy="6.700" r="1.200" fill="#fff9ec"/>'),
  audio: slip('#8d62c9', line('M6.800 11.500V6.400L10.500 5.700V10.700', CREAM, 1.2) + '<g fill="#fff9ec"><circle cx="5.800" cy="11.500" r="1.300"/><circle cx="9.500" cy="10.700" r="1.300"/></g>'),
  video: slip('#a355a8', solid('M6.200 6.200L11.200 9.200L6.200 12.200z')),
  font: slip('#6f7690', line('M5.200 12.200L8 6L10.800 12.200M6.300 10h3.400', CREAM, 1.3)),
  archive: slip('#98743c', line('M8 5.500v1M8 8v1M8 10.500v2', CREAM, 1.8)),
  lock: slip('#8a7a52', solid('M5 8.700h6v3.900H5z') + line('M6.300 8.500V7.400a1.700 1.700 0 0 1 3.400 0V8.500', CREAM, 1.2)),
  key: slip('#94801c', '<circle cx="6.500" cy="7.500" r="1.500" fill="none" stroke="#fff9ec" stroke-width="1.200"/>' + line('M7.600 8.600L10.800 11.800M9.500 10.500L10.500 9.500', CREAM, 1.2)),
  license: slip('#6f7fa2', line('M5.200 6.300h5.600', CREAM, 1.1) + '<rect x="5.700" y="8.200" width="4.600" height="4.600" rx=".8" fill="#c9414b"/>' + line('M8 9.200v2.600M6.900 10.500h2.200', CREAM, 0.9))
}

const at = 'M'
const kinds = {
  '': ['#5479b8', ''],
  source: ['#3d78c4', line(`${at}6.400 8L4.700 9.700L6.400 11.400M9.600 8L11.300 9.700L9.600 11.400`, CREAM, 1.2)],
  components: ['#1f88a6', solid('M8 6.900L10.900 9.700L8 12.500L5.100 9.700z')],
  tests: ['#2f8c84', line('M5.300 9.800L7.200 11.600L10.700 7.900', CREAM, 1.5)],
  docs: ['#5a86b8', line('M5 8.300h6M5 10h6M5 11.700h3.500', CREAM, 1.1)],
  media: ['#4b8b6a', solid('M4.500 12L7 8.400L8.700 10.500L9.700 9.400L11.500 12z')],
  config: ['#7a7f9c', line('M5 8.500h6M5 11h6', CREAM, 1.1) + '<g fill="#fff9ec"><circle cx="9.300" cy="8.500" r="1.100"/><circle cx="6.700" cy="11" r="1.100"/></g>'],
  scripts: ['#4d7f63', line('M5 8.200L6.800 9.800L5 11.400M8.200 11.500h2.800', CREAM, 1.2)],
  server: ['#8d62c9', line('M5 8.300h6M5 11.200h6', CREAM, 1.6)],
  database: ['#3f7f8f', line('M5.200 8.200q2.800 1.500 5.600 0M5.200 10.200q2.800 1.500 5.600 0M5.200 8.200v3.200q2.800 1.500 5.600 0V8.200', CREAM, 1)],
  styles: ['#a355a8', line('M7 7.800L6.400 12M9.700 7.800L9.100 12M5 9h6.200M4.800 10.900H11', CREAM, 1)],
  git: ['#cb5438', '<g fill="#fff9ec"><circle cx="6.300" cy="8.200" r="1"/><circle cx="6.300" cy="11.500" r="1"/><circle cx="9.900" cy="9" r="1"/></g>' + line('M6.300 8.200v3.300M9.900 9q0 1.400-3.300 1.600', CREAM, 0.9)],
  packages: ['#a8703c', line('M5.300 8.600L8 7.300L10.700 8.600V11.300L8 12.600L5.300 11.300zM5.300 8.600L8 9.900L10.700 8.600M8 9.900v2.700', CREAM, 0.9)]
}

mkdirSync(dir, { recursive: true })
for (const name of readdirSync(dir)) if (name.endsWith('.svg')) rmSync(new URL(name, dir))
for (const [name, body] of Object.entries(files)) writeFileSync(new URL(`${name}.svg`, dir), body)
for (const [name, [colour, mark]] of Object.entries(kinds)) {
  const id = name ? `folder-${name}` : 'folder'
  writeFileSync(new URL(`${id}.svg`, dir), folder(colour, mark))
  writeFileSync(new URL(`${id}-open.svg`, dir), folderOpen(colour, mark))
}

const spread = (groups, path) => Object.fromEntries(Object.entries(groups).flatMap(([icon, names]) => names.split(' ').map((name) => [name, path(icon)])))
const folders = {
  source: 'src lib app source packages', components: 'components ui widgets views pages screens', tests: 'test tests spec specs __tests__ e2e fixtures',
  docs: 'docs doc documentation', media: 'assets images img icons public static media fonts', config: 'config configs settings .vscode .idea .claude',
  scripts: 'scripts bin tools', server: 'server api backend services workers worker jobs controllers', database: 'db database migrations models prisma supabase',
  styles: 'styles css scss themes', git: '.git .github .husky', packages: 'node_modules vendor dist build'
}
writeFileSync(new URL('theme.json', dir), `${JSON.stringify({
  schemaVersion: 1,
  icons: { file: 'icons/file.svg', folder: 'icons/folder.svg', 'folder-open': 'icons/folder-open.svg' },
  fileNames: spread({
    package: 'package.json gemfile cargo.toml go.mod pyproject.toml requirements.txt podfile package.swift', lock: 'package-lock.json pnpm-lock.yaml yarn.lock gemfile.lock cargo.lock go.sum bun.lock podfile.lock uv.lock',
    docker: 'dockerfile docker-compose.yml docker-compose.yaml compose.yml compose.yaml .dockerignore', git: '.gitignore .gitattributes .gitmodules', license: 'license license.md license.txt',
    document: 'readme readme.md', key: '.env .env.local .env.example .env.development .env.production .env.test', shell: 'makefile procfile .zshrc .bashrc', ruby: 'rakefile config.ru',
    config: 'tsconfig.json .editorconfig .prettierrc .npmrc .nvmrc .tool-versions biome.json'
  }, (icon) => `icons/${icon}.svg`),
  fileExtensions: spread({
    typescript: 'ts mts cts', javascript: 'js mjs cjs', react: 'tsx jsx', test: 'test.ts test.tsx test.js test.mjs spec.ts spec.tsx spec.js', python: 'py pyi ipynb', ruby: 'rb erb rake gemspec', go: 'go', rust: 'rs', swift: 'swift',
    java: 'java jar', kotlin: 'kt kts', c: 'c h cpp cc hpp m mm', php: 'php', vue: 'vue', svelte: 'svelte', shell: 'sh zsh bash fish ps1', markup: 'html htm xml', style: 'css scss sass less',
    database: 'sql db sqlite prisma', graphql: 'graphql gql', document: 'md mdx txt rst', json: 'json jsonc json5', yaml: 'yml yaml', config: 'toml ini conf cfg', table: 'csv tsv xlsx', pdf: 'pdf',
    image: 'png jpg jpeg gif webp avif svg ico', audio: 'mp3 wav m4a ogg flac', video: 'mp4 mov webm mkv', font: 'ttf otf woff woff2', archive: 'zip gz tar tgz 7z rar', lock: 'lock', key: 'pem key crt'
  }, (icon) => `icons/${icon}.svg`),
  folderNames: spread(folders, (icon) => `icons/folder-${icon}.svg`),
  folderNamesExpanded: spread(folders, (icon) => `icons/folder-${icon}-open.svg`)
}, null, 2)}\n`)
