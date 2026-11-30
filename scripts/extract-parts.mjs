import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const transcript = path.join(
  process.env.TRANSCRIPT ||
    'C:/Users/smilw/.cursor/projects/e-Work-Projects-pc-builder/agent-transcripts/02d82788-4b6d-4ccc-98f3-e45460b94b27/02d82788-4b6d-4ccc-98f3-e45460b94b27.jsonl',
)

const lines = fs.readFileSync(transcript, 'utf8').split('\n')
const firstUser = lines.find((l) => l.includes('"role":"user"') && l.includes('Корпус'))
if (!firstUser) {
  console.error('User message with SVGs not found')
  process.exit(1)
}

const data = JSON.parse(firstUser)
const text = data.message.content.find((c) => c.type === 'text').text

const labels = [
  ['case', 'Корпус'],
  ['motherboard', 'Материнская плата'],
  ['psu', 'Блок питания'],
  ['cpu', 'Процессор'],
  ['ram', 'Оперативная память'],
  ['gpu', 'Видеокарта'],
  ['optical', 'Дисковод'],
  ['cooler', 'Куллер'],
  ['ssd', 'SSD'],
  ['hdd', 'HDD'],
]

const outDir = path.join(root, 'src/assets/parts')
fs.mkdirSync(outDir, { recursive: true })

for (const [file, label] of labels) {
  const start = text.indexOf(label)
  if (start === -1) {
    console.warn('Skip (no label):', file)
    continue
  }
  const svgStart = text.indexOf('<svg', start)
  const svgEnd = text.indexOf('</svg>', svgStart) + 6
  if (svgStart === -1 || svgEnd <= svgStart) {
    console.warn('Skip (no svg):', file)
    continue
  }
  const svg = text.slice(svgStart, svgEnd) + '\n'
  const outPath = path.join(outDir, `${file}.svg`)
  fs.writeFileSync(outPath, svg, 'utf8')
  console.log(file, fs.statSync(outPath).size)
}