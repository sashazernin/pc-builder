import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const transcript = path.join(
  'C:/Users/smilw/.cursor/projects/e-Work-Projects-pc-builder/agent-transcripts/02d82788-4b6d-4ccc-98f3-e45460b94b27/02d82788-4b6d-4ccc-98f3-e45460b94b27.jsonl',
)

const lines = fs.readFileSync(transcript, 'utf8').split('\n')
const line = [...lines]
  .reverse()
  .find((l) => l.includes('viewBox=\\"0 0 154 457\\"') || l.includes('width=\\"154\\" height=\\"457\\"'))
if (!line) {
  console.error('Motherboard SVG (154x457) not found in transcript')
  process.exit(1)
}

const data = JSON.parse(line)
const text = data.message.content.find((c) => c.type === 'text').text

const afterMb = text.split('Материнская плата').pop() ?? text
const beforePsu = afterMb.split('Блок питания')[0] ?? afterMb
const svgStart = beforePsu.indexOf('<svg')
const svgEnd = beforePsu.indexOf('</svg>', svgStart) + 6
if (svgStart === -1) {
  console.error('SVG block not found')
  process.exit(1)
}

const svg = beforePsu.slice(svgStart, svgEnd) + '\n'
const out = path.join(__dirname, '../src/assets/parts/motherboard.svg')
fs.writeFileSync(out, svg, 'utf8')
console.log('written', out, fs.statSync(out).size, 'bytes')