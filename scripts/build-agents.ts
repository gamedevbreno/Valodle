/**
 * Gera src/data/agents.json e as imagens em public/img/agents e public/img/roles.
 *
 *   npm run data:agents
 *
 * Nomes, função, habilidades e imagens vêm da valorant-api.com (em português).
 * Gênero, país, lançamento e kit vêm de scripts/data/agents-meta.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const IMG = join(ROOT, 'public', 'img', 'agents')
const ROLES = join(ROOT, 'public', 'img', 'roles')

interface ApiAgent {
  displayName: string
  displayIcon: string
  role: { displayName: string; displayIcon: string }
  abilities: { slot: string; displayName: string; displayIcon: string | null }[]
}
interface Meta { gender: string; country: string | null; release: string; kit: string[] }

const ROLE: Record<string, string> = {
  Duelista: 'duelist', Iniciador: 'initiator', Controlador: 'controller', Sentinela: 'sentinel',
}

async function saveImage(url: string, file: string, size: number) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} em ${url}`)
  await sharp(Buffer.from(await res.arrayBuffer())).resize(size, size, { fit: 'inside' }).webp({ quality: 85 }).toFile(join(IMG, file))
  return `img/agents/${file}`
}

const meta = JSON.parse(readFileSync(join(ROOT, 'scripts', 'data', 'agents-meta.json'), 'utf8')) as Record<string, Meta>
const res = await fetch('https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=pt-BR')
if (!res.ok) throw new Error(`valorant-api.com respondeu ${res.status}`)
const { data } = (await res.json()) as { data: ApiAgent[] }

mkdirSync(IMG, { recursive: true })
mkdirSync(ROLES, { recursive: true })
// Ícones das funções: usados como máscara em src/components/RoleIcon.tsx, então vão como vieram
for (const [name, role] of Object.entries(ROLE)) {
  const url = data.find((a) => a.role.displayName.trim() === name)!.role.displayIcon
  const icon = await fetch(url)
  if (!icon.ok) throw new Error(`${icon.status} em ${url}`)
  writeFileSync(join(ROLES, `${role}.png`), Buffer.from(await icon.arrayBuffer()))
}
// Tecla de cada habilidade; a passiva fica de fora
const SLOTS = [['c', 'Grenade'], ['q', 'Ability1'], ['e', 'Ability2'], ['x', 'Ultimate']]
const agents = []
for (const a of data.sort((x, y) => x.displayName.localeCompare(y.displayName))) {
  const id = a.displayName.toLowerCase().replace(/[^a-z0-9]/g, '')
  const m = meta[id]
  const role = ROLE[a.role.displayName.trim()]
  if (!m || !role) {
    console.warn(`⚠ ${a.displayName} ficou de fora: falta em agents-meta.json ou função desconhecida`)
    continue
  }
  const abilities = []
  for (const [slot, api] of SLOTS) {
    const b = a.abilities.find((x) => x.slot === api)!
    abilities.push({ slot, name: b.displayName, icon: await saveImage(b.displayIcon!, `${id}-${slot}.webp`, 96) })
  }
  agents.push({
    id,
    name: a.displayName,
    role,
    ...m,
    icon: await saveImage(a.displayIcon, `${id}.webp`, 128),
    abilities,
  })
}
writeFileSync(join(ROOT, 'src', 'data', 'agents.json'), JSON.stringify(agents, null, 1) + '\n')
console.log(`✔ ${agents.length} agentes`)
