import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const transcript = path.join(
  'C:/Users/smilw/.cursor/projects/e-Work-Projects-pc-builder/agent-transcripts/02d82788-4b6d-4ccc-98f3-e45460b94b27/02d82788-4b6d-4ccc-98f3-e45460b94b27.jsonl',
)

const lines = fs.readFileSync(transcript, 'utf8').split('\n')
const line = lines.find((l) => l.includes('pattern0_14_61'))
if (!line) {
  console.error('Transcript line not found')
  process.exit(1)
}

const data = JSON.parse(line)
const text = data.message.content.find((c) => c.type === 'text').text
const m = text.match(/<svg width="1024"[\s\S]*<\/svg>/)
if (!m) {
  console.error('SVG not matched, text length', text.length)
  process.exit(1)
}

const out = path.join(__dirname, '../src/assets/parts/motherboard-real.svg')
fs.writeFileSync(out, m[0], 'utf8')
console.log('written', out, fs.statSync(out).size, 'bytes')