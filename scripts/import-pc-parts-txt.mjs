import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const srcPath =
  process.argv[2] ??
  path.join(
    'C:/Users/smilw/.cursor/projects/e-Work-Projects-pc-builder/attachments/02d82788-4b6d-4ccc-98f3-e45460b94b27/pc_parts.txt',
  )

const NAME_TO_FILE = {
  Материнка: 'motherboard.svg',
  Процессор: 'cpu.svg',
  'Блок питания': 'psu.svg',
  Оперативка: 'ram.svg',
  Дисковод: 'optical.svg',
  SSD: 'ssd.svg',
  HDD: 'hdd.svg',
  Видеокарта: 'gpu.svg',
  Куллер: 'cooler.svg',
  Корпус: 'case.svg',
}

function normalizeSvg(raw) {
  let pathIndex = 0
  const withClasses = raw.replace(/<path\b/g, () => {
    const role = pathIndex === 0 ? 'fill' : 'stroke'
    pathIndex += 1
    return `<path class="pc-part-art__${role}"`
  })

  return (
    withClasses
      .replace(/\swidth="[^"]*"/gi, '')
      .replace(/\sheight="[^"]*"/gi, '')
      // убрать вшитые цвета с path (корневой fill="none" остаётся)
      .replace(/(<path\b[^>]*?)\sfill="[^"]*"/gi, '$1')
      .replace(/(<path\b[^>]*?)\sstroke="[^"]*"/gi, '$1')
      .trim() + '\n'
  )
}

function parseSections(text) {
  const sections = []
  let currentName = null
  let svgLines = []

  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('<svg')) {
      svgLines = [line]
      continue
    }
    if (svgLines.length > 0) {
      if (line.startsWith('<path') || line === '</svg>') {
        svgLines.push(line)
        if (line === '</svg>') {
          sections.push({ name: currentName, svg: svgLines.join('\n') })
          svgLines = []
        }
      }
      continue
    }
    const trimmed = line.trim()
    if (trimmed && !trimmed.startsWith('<')) {
      currentName = trimmed
    }
  }
  return sections
}

const text = fs.readFileSync(srcPath, 'utf8')
const outDir = path.join(__dirname, '../src/assets/parts')

for (const { name, svg } of parseSections(text)) {
  const file = NAME_TO_FILE[name]
  if (!file) {
    console.warn('skip unknown section:', name)
    continue
  }
  const out = path.join(outDir, file)
  fs.writeFileSync(out, normalizeSvg(svg), 'utf8')
  console.log('written', file, name)
}