/**
 * Gera src/data/teams.json a partir das páginas públicas de eventos do vlr.gg.
 *
 *   node scripts/build-data.ts            (usa o cache em scripts/.cache)
 *   node scripts/build-data.ts --refresh  (baixa tudo de novo)
 *   node scripts/build-data.ts --refresh-players  (baixa de novo só os perfis, pra atualizar o time atual)
 *
 * Por evento são lidas 3 páginas: stats dos jogadores, times (elencos dos
 * playoffs) e partidas (para achar o campeão). As respostas ficam em cache e
 * há um intervalo entre requisições para não sobrecarregar o site.
 *
 * O que vem do vlr.gg: elencos, agentes, rounds, rating e ACS; e, do perfil de
 * cada jogador, a foto, o time atual, os times antigos e os agentes da carreira
 * (src/data/current.json).
 * O que é calculado aqui: função (pelos agentes) e rating 0–100.
 * O que é manual: cores e nomes curtos (scripts/data/overrides.json) e IGLs com fonte (scripts/data/igls.json).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { validateUpdate } from './validate-update.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(ROOT, 'scripts', '.cache')
const OUT = join(ROOT, 'src', 'data', 'teams.json')
const OUT_CURRENT = join(ROOT, 'src', 'data', 'current.json')
const OVERRIDES = join(ROOT, 'scripts', 'data', 'overrides.json')
const IGLS = join(ROOT, 'scripts', 'data', 'igls.json')
const REFRESH = process.argv.includes('--refresh')
const NO_IMAGES = process.argv.includes('--no-images')
const STRICT = process.argv.includes('--strict')
const CHECK_ONLY = process.argv.includes('--check-only')
const REFRESH_PLAYERS = REFRESH || process.argv.includes('--refresh-players')
const DELAY_MS = 1500
const UA = 'valodle-data-script/0.1'

type Role = 'duelist' | 'initiator' | 'controller' | 'sentinel' | 'flex'
type Region = 'Americas' | 'EMEA' | 'Pacific' | 'China'

interface EventDef { id: number; slug: string; name: string; year: number }

// IDs dos eventos internacionais no vlr.gg (páginas /vct-AAAA)
const EVENTS: EventDef[] = [
  { id: 353, slug: 'valorant-champions-tour-stage-2-masters-reykjav-k', name: 'Masters Reykjavík 2021', year: 2021 },
  { id: 466, slug: 'valorant-champions-tour-stage-3-masters-berlin', name: 'Masters Berlin 2021', year: 2021 },
  { id: 449, slug: 'valorant-champions-2021', name: 'Champions 2021', year: 2021 },
  { id: 926, slug: 'valorant-champions-tour-stage-1-masters-reykjav-k', name: 'Masters Reykjavík 2022', year: 2022 },
  { id: 1014, slug: 'valorant-champions-tour-stage-2-masters-copenhagen', name: 'Masters Copenhagen 2022', year: 2022 },
  { id: 1015, slug: 'valorant-champions-2022', name: 'Champions 2022', year: 2022 },
  { id: 1188, slug: 'champions-tour-2023-lock-in-s-o-paulo', name: 'LOCK//IN São Paulo 2023', year: 2023 },
  { id: 1494, slug: 'champions-tour-2023-masters-tokyo', name: 'Masters Tokyo 2023', year: 2023 },
  { id: 1657, slug: 'valorant-champions-2023', name: 'Champions 2023', year: 2023 },
  { id: 1921, slug: 'champions-tour-2024-masters-madrid', name: 'Masters Madrid 2024', year: 2024 },
  { id: 1999, slug: 'champions-tour-2024-masters-shanghai', name: 'Masters Shanghai 2024', year: 2024 },
  { id: 2097, slug: 'valorant-champions-2024', name: 'Champions 2024', year: 2024 },
  { id: 2281, slug: 'valorant-masters-bangkok-2025', name: 'Masters Bangkok 2025', year: 2025 },
  { id: 2282, slug: 'valorant-masters-toronto-2025', name: 'Masters Toronto 2025', year: 2025 },
  { id: 2283, slug: 'valorant-champions-2025', name: 'Champions 2025', year: 2025 },
  { id: 2760, slug: 'valorant-masters-santiago-2026', name: 'Masters Santiago 2026', year: 2026 },
  { id: 2765, slug: 'valorant-masters-london-2026', name: 'Masters London 2026', year: 2026 },
  { id: 2766, slug: 'valorant-champions-2026', name: 'Champions 2026', year: 2026 },
]

const AGENT_ROLE = Object.fromEntries(
  (JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'agents.json'), 'utf8')) as { id: string; role: Exclude<Role, 'flex'> }[])
    .map(({ id, role }) => [id, role]),
) as Partial<Record<string, Exclude<Role, 'flex'>>>

const COUNTRY_REGION: Record<string, Region> = {
  us: 'Americas', ca: 'Americas', br: 'Americas', cl: 'Americas', ar: 'Americas', mx: 'Americas',
  pe: 'Americas', co: 'Americas', uy: 'Americas', ve: 'Americas', pr: 'Americas', do: 'Americas',
  jp: 'Pacific', kr: 'Pacific', sg: 'Pacific', my: 'Pacific', id: 'Pacific', ph: 'Pacific',
  th: 'Pacific', vn: 'Pacific', au: 'Pacific', nz: 'Pacific', in: 'Pacific', tw: 'Pacific',
  hk: 'Pacific', mo: 'Pacific',
  cn: 'China',
}

// ───────────────────────── rede + cache ─────────────────────────

let lastFetch = 0
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const cacheFile = (url: string) => join(CACHE, url.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '_') + '.html')

async function get(url: string, refresh = REFRESH): Promise<string> {
  const file = cacheFile(url)
  if (!refresh && existsSync(file)) return readFileSync(file, 'utf8')
  const wait = lastFetch + DELAY_MS - Date.now()
  if (wait > 0) await sleep(wait)
  lastFetch = Date.now()
  process.stdout.write(`  GET ${url}\n`)
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`${res.status} em ${url}`)
  const html = await res.text()
  mkdirSync(CACHE, { recursive: true })
  writeFileSync(file, html)
  return html
}

// ───────────────────────── parsing ─────────────────────────

const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&#039;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()

interface StatRow {
  playerId: string
  name: string
  tag: string
  country: string
  agents: Record<string, number> // agente -> fração dos mapas
  rounds: number
  rating: number | null
  acs: number
}

function parseStats(html: string): StatRow[] {
  const body = html.slice(html.indexOf('<tbody'), html.indexOf('</tbody>'))
  const rows: StatRow[] = []
  for (const tr of body.split('<tr').slice(1)) {
    const id = tr.match(/href="\/player\/(\d+)\//)?.[1]
    const name = tr.match(/st-pl-name[^>]*>([^<]+)/)?.[1]
    if (!id || !name) continue
    const col = (c: string) => tr.match(new RegExp(`data-col="${c}"[^>]*>([^<]*)<`))?.[1]?.trim() ?? ''
    const agents: Record<string, number> = {}
    for (const m of tr.matchAll(/agents\/([a-z0-9_-]+)\.png"[^>]*>\s*<span class="st-agent-n">(\d+)%/g)) {
      agents[m[1]] = Number(m[2]) / 100
    }
    const rating = col('rating')
    rows.push({
      playerId: id,
      name: decode(name),
      tag: decode(tr.match(/st-pl-country">([^<]*)/)?.[1] ?? ''),
      country: tr.match(/flag mod-([a-z]+)/)?.[1] ?? '',
      agents,
      rounds: Number(col('rnd')) || 0,
      rating: rating && Number.isFinite(Number(rating)) ? Number(rating) : null,
      acs: Number(col('acs')) || 0,
    })
  }
  return rows
}

interface EventTeam { name: string; players: Set<string>; logo?: string }

function parseEventTeams(html: string): EventTeam[] {
  return html.split('class="wf-card event-team"').slice(1).map((block) => ({
    name: decode(block.match(/event-team-name"[^>]*>([^<]+)</)?.[1] ?? ''),
    players: new Set([...block.matchAll(/href="\/player\/(\d+)\//g)].map((m) => m[1])),
    logo: block.match(/<img src="(\/\/owcdn\.net\/[^"]+)" class="event-team-players-mask-team"/)?.[1],
  })).filter((t) => t.name)
}

/** Foto do jogador na página dele (só imagens do CDN; o placeholder é ignorado). */
type TeamStatus = 'inativo' | 'técnico'

/**
 * Time atual pelo "Current Teams" do perfil; null se ele está sem time.
 * Se tiver mais de um, vale o time em que ele joga, depois o em que está inativo, por último o em que é técnico.
 */
function parseCurrentTeam(html: string): { name: string; logo?: string; status?: TeamStatus } | null {
  const a = html.indexOf('Current Teams')
  if (a < 0) return null
  const end = html.indexOf('<h2', a)
  const block = html.slice(a, end < 0 ? undefined : end)
  const items = [...block.matchAll(/<a class="wf-module-item[\s\S]*?<\/a>/g)].flatMap(([item]) => {
    const name = item.match(/font-weight: 500;">\s*([^<]+?)\s*<\/div>/)?.[1]
    if (!name) return []
    const logo = item.match(/<img src="([^"]+)"/)?.[1].trim()
    const status: TeamStatus | undefined = /coach/i.test(item) ? 'técnico' : /Inactive from/i.test(item) ? 'inativo' : undefined
    return [{ name: decode(name), ...(logo?.includes('owcdn.net') ? { logo } : {}), ...(status ? { status } : {}) }]
  })
  const rank = (s?: TeamStatus) => (s === undefined ? 0 : s === 'inativo' ? 1 : 2)
  return items.sort((x, y) => rank(x.status) - rank(y.status))[0] ?? null
}

/** Nomes dos times em "Past Teams" no perfil (como jogador ou como staff). */
function parsePastTeams(html: string): string[] {
  const a = html.indexOf('Past Teams')
  if (a < 0) return []
  const end = html.indexOf('<h2', a)
  const block = html.slice(a, end < 0 ? undefined : end)
  return [...block.matchAll(/<a class="wf-module-item[\s\S]*?font-weight: 500;">\s*([^<]+?)\s*<\/div>/g)].map((m) => decode(m[1]))
}

/** Uso de agentes na carreira, do mais jogado pro menos. */
function parseAgentUsage(html: string) {
  return [...html.matchAll(/<td class="mod-agent">\s*<img[^>]*alt="([^"]+)"[^>]*>\s*<\/td>\s*<td class="mod-use">\((\d+)\)\s*(\d+)%/g)]
    .map(([, name, maps, percent]) => ({
      agent: name.toLowerCase().replace(/[^a-z0-9]/g, ''),
      maps: Number(maps),
      percent: Number(percent),
    }))
    .sort((a, b) => b.maps - a.maps)
}

function parsePlayerPhoto(html: string): string | undefined {
  const i = html.indexOf('wf-avatar mod-player')
  if (i < 0) return undefined
  return html.slice(i, i + 600).match(/<img src="(\/\/owcdn\.net\/[^"]+)"/)?.[1]
}

// ───────────────────────── imagens ─────────────────────────

let lastImg = 0
async function saveThumb(src: string, out: string, kind: 'photo' | 'logo'): Promise<boolean> {
  if (existsSync(out) && !REFRESH) return true
  const url = src.startsWith('//') ? `https:${src}` : src
  const raw = join(CACHE, 'img', url.replace(/^https?:\/\//, '').replace(/[^a-z0-9.]+/gi, '_'))
  let buf: Buffer
  if (existsSync(raw)) {
    buf = readFileSync(raw)
  } else {
    const wait = lastImg + 400 - Date.now()
    if (wait > 0) await sleep(wait)
    lastImg = Date.now()
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (!res.ok) return false
    buf = Buffer.from(await res.arrayBuffer())
    mkdirSync(dirname(raw), { recursive: true })
    writeFileSync(raw, buf)
  }
  mkdirSync(dirname(out), { recursive: true })
  const img = sharp(buf)
  if (kind === 'photo') img.resize(96, 96, { fit: 'cover', position: 'top' })
  else img.resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  await img.webp({ quality: 80 }).toFile(out)
  return true
}

interface MatchInfo { teams: [string, string]; scores: [number, number]; label: string }

function parseMatches(html: string): MatchInfo[] {
  const out: MatchInfo[] = []
  for (const block of html.split('match-item-vs"').slice(1)) {
    const names = [...block.matchAll(/<div class="text-of">\s*<span class="flag[^"]*"><\/span>\s*([^<]+?)\s*<\/div>/g)].map((m) => decode(m[1]))
    const scores = [...block.matchAll(/match-item-vs-team-score[^>]*>\s*(\d+)/g)].map((m) => Number(m[1]))
    const label = block.match(/match-item-event-series[^>]*>\s*([^<]+?)\s*<\/div>/)?.[1] ?? ''
    if (names.length >= 2 && scores.length >= 2) out.push({ teams: [names[0], names[1]], scores: [scores[0], scores[1]], label })
  }
  return out
}

function findChampion(matches: MatchInfo[]): string | undefined {
  const gf = matches.filter((m) => /grand final/i.test(m.label)).pop()
  if (!gf || gf.scores[0] === gf.scores[1]) return undefined
  return gf.scores[0] > gf.scores[1] ? gf.teams[0] : gf.teams[1]
}

/** A sigla é uma subsequência do nome? ("BME" em "BOOM Esports", "XIA" em "XERXIA") */
function tagMatches(tag: string, name: string): boolean {
  const t = tag.toLowerCase().replace(/[^a-z0-9ü]/g, '')
  const n = name.toLowerCase().replace(/[^a-z0-9ü]/g, '')
  if (!t || !n || t[0] !== n[0]) return false
  let i = 0
  for (const ch of n) if (ch === t[i]) i++
  return i === t.length
}

const initials = (name: string) =>
  name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map((w) => w[0]).join('')

// ───────────────────────── montagem ─────────────────────────

/** player null = o time jogava sem IGL fixo; time ausente do arquivo = não sabemos */
interface IglEntry { player: string | null; confidence: 'alta' | 'media'; source?: string; note?: string }

interface Overrides {
  teams: Record<string, { short?: string; tag?: string; color?: string; region?: Region; rename?: string }>
  tagNames: Record<string, string>
}

interface Agg {
  playerId: string
  name: string
  country: string
  rounds: number
  samples: StatRow[]
  acsSum: number
  agentRounds: Record<string, number>
}

interface TeamYear {
  key: string
  name: string
  year: number
  tags: Map<string, number>
  events: Set<string>
  titles: string[]
  logo?: string
  players: Map<string, Agg>
}

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function hashColor(s: string): string {
  let h = 0
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return `hsl(${h % 360} 55% 45%)`
}

async function main() {
  const ov: Overrides = JSON.parse(readFileSync(OVERRIDES, 'utf8'))
  const igls: Record<string, IglEntry> = JSON.parse(readFileSync(IGLS, 'utf8'))
  const teamYears = new Map<string, TeamYear>()
  const latestLogo = new Map<string, string>()
  const warnings: string[] = []

  for (const ev of EVENTS) {
    console.log(`▸ ${ev.name}`)
    let statsHtml: string, eventHtml: string, matchesHtml: string
    try {
      statsHtml = await get(`https://www.vlr.gg/event/stats/${ev.id}/${ev.slug}`)
      eventHtml = await get(`https://www.vlr.gg/event/${ev.id}/${ev.slug}`)
      matchesHtml = await get(`https://www.vlr.gg/event/matches/${ev.id}/${ev.slug}/?series_id=all`)
    } catch (e) {
      if (STRICT) throw e
      warnings.push(`${ev.name}: falha ao baixar (${(e as Error).message})`)
      continue
    }
    const stats = parseStats(statsHtml)
    if (stats.length === 0) {
      if (STRICT) throw new Error(`${ev.name}: sem estatísticas`)
      warnings.push(`${ev.name}: sem estatísticas (evento ainda não aconteceu?)`)
      continue
    }
    const eventTeams = parseEventTeams(eventHtml)
    const matches = parseMatches(matchesHtml)
    const allNames = new Set(matches.flatMap((m) => m.teams))
    for (const t of eventTeams) allNames.add(t.name)
    // Times que só jogaram showmatch (ex.: "Team tarik") não entram na base
    const realNames = new Set([
      ...matches.filter((m) => !/showmatch/i.test(m.label)).flatMap((m) => m.teams),
      ...eventTeams.map((t) => t.name),
    ])
    const showOnly = new Set([...allNames].filter((n) => !realNames.has(n)))

    // 1) sigla -> nome pelos jogadores listados na página do evento
    const tagToName = new Map<string, string>()
    for (const row of stats) {
      const t = eventTeams.find((et) => et.players.has(row.playerId))
      if (t && row.tag && !tagToName.has(row.tag)) tagToName.set(row.tag, t.name)
    }
    // 2) siglas restantes: override manual ou única subsequência entre os times do evento
    const used = new Set(tagToName.values())
    for (const tag of new Set(stats.map((r) => r.tag))) {
      if (tagToName.has(tag)) continue
      const manual = ov.tagNames[`${tag}|${ev.id}`] ?? ov.tagNames[`${tag}|${ev.year}`] ?? ov.tagNames[tag]
      if (manual) {
        tagToName.set(tag, manual)
        used.add(manual)
        continue
      }
      let cands = [...allNames].filter((n) => !used.has(n) && tagMatches(tag, n))
      // Desempate: iniciais das palavras ("TL" = Team Liquid), depois times reais
      if (cands.length > 1) {
        const byInitials = cands.filter((n) => initials(n) === tag.toLowerCase())
        if (byInitials.length >= 1) cands = byInitials
      }
      if (cands.length > 1) {
        const real = cands.filter((n) => realNames.has(n))
        if (real.length >= 1) cands = real
      }
      if (cands.length === 1) {
        tagToName.set(tag, cands[0])
        used.add(cands[0])
      } else {
        warnings.push(`${ev.name}: sigla "${tag}" sem nome (${cands.length} candidatos: ${cands.join(', ') || '-'}) — usei a sigla`)
        tagToName.set(tag, tag)
      }
    }

    const champion = findChampion(matches)
    if (STRICT && (!champion || !eventTeams.length)) throw new Error(`${ev.name}: evento incompleto`)
    if (!champion) warnings.push(`${ev.name}: campeão não encontrado`)

    for (const row of stats) {
      const rawName = tagToName.get(row.tag) ?? row.tag
      if (showOnly.has(rawName)) continue
      const name = ov.teams[rawName]?.rename ?? rawName
      const key = `${slug(name)}-${ev.year}`
      let ty = teamYears.get(key)
      if (!ty) {
        ty = { key, name, year: ev.year, tags: new Map(), events: new Set(), titles: [], players: new Map() }
        teamYears.set(key, ty)
      }
      ty.tags.set(row.tag, (ty.tags.get(row.tag) ?? 0) + row.rounds)
      if (!ty.events.has(ev.name)) {
        ty.events.add(ev.name)
        if (champion === rawName) ty.titles.push(ev.name)
      }
      let p = ty.players.get(row.playerId)
      if (!p) {
        p = { playerId: row.playerId, name: row.name, country: row.country, rounds: 0, samples: [], acsSum: 0, agentRounds: {} }
        ty.players.set(row.playerId, p)
      }
      p.rounds += row.rounds
      p.samples.push(row)
      p.acsSum += row.acs * row.rounds
      for (const [a, f] of Object.entries(row.agents)) p.agentRounds[a] = (p.agentRounds[a] ?? 0) + f * row.rounds
    }

    // Logos (só os times listados na página do evento têm)
    for (const et of eventTeams) {
      if (!et.logo) continue
      const name = ov.teams[et.name]?.rename ?? et.name
      latestLogo.set(name, et.logo)
      const ty = teamYears.get(`${slug(name)}-${ev.year}`)
      if (ty) ty.logo = et.logo
    }
  }

  // ── Elencos: os 5 com mais rounds; descarta times sem 5 jogadores ──
  interface Built {
    ty: TeamYear
    players: { agg: Agg; role: Role; r: number; acs: number; agents: string[] }[]
  }
  const built: Built[] = []
  for (const ty of teamYears.values()) {
    const top = [...ty.players.values()].filter((p) => p.rounds > 0).sort((a, b) => b.rounds - a.rounds).slice(0, 5)
    if (top.length < 5) continue
    built.push({
      ty,
      players: top.map((agg) => {
        const roleShare: Record<string, number> = {}
        let total = 0
        for (const [a, r] of Object.entries(agg.agentRounds)) {
          const role = AGENT_ROLE[a]
          if (!role) { warnings.push(`agente desconhecido "${a}" (${agg.name})`); continue }
          roleShare[role] = (roleShare[role] ?? 0) + r
          total += r
        }
        const [mainRole, share] = Object.entries(roleShare).sort((a, b) => b[1] - a[1])[0] ?? ['flex', 0]
        const role: Role = total > 0 && share / total >= 0.6 ? (mainRole as Role) : 'flex'
        const agents = Object.entries(agg.agentRounds).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a]) => a)
        return { agg, role, r: 0, acs: agg.acsSum / agg.rounds, agents }
      }),
    })
  }

  // ── Rating 0–100 ──
  // 1) rating do vlr "encolhido" em direção à média da função (amostra pequena pesa menos)
  // 2) z-score dentro da função (controladores não são punidos por matar menos)
  const PRIOR_ROUNDS = 150
  const all = built.flatMap((b) => b.players)
  const roleMean = new Map<Role, number>()
  for (const role of new Set(all.map((p) => p.role))) {
    const ps = all.filter((p) => p.role === role)
    // Ajuste linear ACS → rating por função, ponderado pelos rounds observados.
    // Shanghai 2024 tem ACS, mas o VLR não informa rating para o evento.
    const known = ps.flatMap(p => p.agg.samples).filter(s => s.rating !== null && s.acs > 0 && s.rounds > 0)
    if (!known.length) throw new Error(`Sem amostras para estimar rating de ${role}`)
    const sum = (value: (s: StatRow) => number) => known.reduce((n, s) => n + s.rounds * value(s), 0)
    const weight = sum(() => 1)
    const avgACS = sum(s => s.acs) / weight
    const avgR = sum(s => s.rating!) / weight
    const variance = sum(s => (s.acs - avgACS) ** 2)
    const slope = variance ? sum(s => (s.acs - avgACS) * (s.rating! - avgR)) / variance : 0
    for (const p of ps) {
      p.r = p.agg.samples.reduce((total, s) => {
        const estimate = s.acs > 0 ? avgR + slope * (s.acs - avgACS) : avgR
        return total + (s.rating ?? estimate) * s.rounds
      }, 0) / p.agg.rounds
    }
    roleMean.set(role, ps.reduce((s, p) => s + p.r * p.agg.rounds, 0) / ps.reduce((s, p) => s + p.agg.rounds, 0))
  }
  const shrunkOf = new Map<(typeof all)[number], number>()
  for (const p of all) {
    shrunkOf.set(p, (p.r * p.agg.rounds + roleMean.get(p.role)! * PRIOR_ROUNDS) / (p.agg.rounds + PRIOR_ROUNDS))
  }
  const stat = (xs: number[]) => {
    const m = xs.reduce((a, b) => a + b, 0) / xs.length
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length) || 0.1
    return { m, sd }
  }
  const roleStats = new Map(
    [...roleMean.keys()].map((role) => [role, stat(all.filter((p) => p.role === role).map((p) => shrunkOf.get(p)!))]),
  )

  // ── Fotos e logos: miniaturas em public/img (caminhos relativos à base do site) ──
  const photoOf = new Map<string, string>()
  const logoOf = new Map<string, string>()
  {
    const ids = [...new Set(built.flatMap((b) => b.players.map((p) => p.agg.playerId)))]
    console.log(`\n▸ Fotos de ${ids.length} jogadores`)
    let n = 0
    for (const id of ids) {
      if (++n % 50 === 0) console.log(`  ${n}/${ids.length}`)
      const rel = `img/players/${id}.webp`
      try {
        if (existsSync(join(ROOT, 'public', rel)) && !REFRESH) { photoOf.set(id, rel); continue }
        if (NO_IMAGES) continue
        const src = parsePlayerPhoto(await get(`https://www.vlr.gg/player/${id}`))
        if (src && (await saveThumb(src, join(ROOT, 'public', rel), 'photo'))) photoOf.set(id, rel)
      } catch (e) {
        warnings.push(`foto do jogador ${id}: ${(e as Error).message}`)
      }
    }
    console.log(`  ${photoOf.size} fotos`)
    for (const { ty } of built) {
      const src = ty.logo ?? latestLogo.get(ty.name)
      if (!src) continue
      const rel = `img/teams/${src.split('/').pop()!.replace(/\.\w+$/, '')}.webp`
      if (NO_IMAGES) { if (existsSync(join(ROOT, 'public', rel))) logoOf.set(ty.key, rel); continue }
      try {
        if (await saveThumb(src, join(ROOT, 'public', rel), 'logo')) logoOf.set(ty.key, rel)
      } catch (e) {
        warnings.push(`logo de ${ty.name}: ${(e as Error).message}`)
      }
    }
    console.log(`  ${logoOf.size} de ${built.length} times com logo`)
  }

  const teams = built.map(({ ty, players }) => {
    const meta = ov.teams[ty.name] ?? {}
    const tag = meta.tag ?? [...ty.tags].sort((a, b) => b[1] - a[1])[0][0]
    const regionVotes = new Map<Region, number>()
    for (const p of players) {
      const reg = COUNTRY_REGION[p.agg.country] ?? 'EMEA'
      regionVotes.set(reg, (regionVotes.get(reg) ?? 0) + 1)
    }
    const region = meta.region ?? [...regionVotes].sort((a, b) => b[1] - a[1])[0][0]
    const iglEntry = igls[`${ty.name}|${ty.year}`]
    const iglName = iglEntry?.player
    if (!iglEntry) warnings.push(`sem IGL definido: "${ty.name}|${ty.year}" (${players.map((p) => p.agg.name).join(', ')})`)
    else if (iglName && !players.some((p) => p.agg.name.toLowerCase() === iglName.toLowerCase()))
      warnings.push(`IGL "${iglName}" não está no elenco de ${ty.name} ${ty.year}`)

    return {
      id: ty.key,
      team: meta.short ?? ty.name,
      tag,
      year: ty.year,
      region,
      color: meta.color ?? hashColor(ty.name),
      ...(logoOf.has(ty.key) ? { logo: logoOf.get(ty.key) } : {}),
      events: [...ty.events],
      ...(ty.titles.length ? { titles: ty.titles } : {}),
      ...(iglEntry ? {} : { iglUnknown: true }),
      players: players.map((p) => {
        const { m, sd } = roleStats.get(p.role)!
        const z = (shrunkOf.get(p)! - m) / sd
        const rating = Math.round(Math.max(68, Math.min(98, 82 + z * 5)))
        return {
          id: p.agg.playerId,
          name: p.agg.name,
          ...(p.agg.country && p.agg.country !== 'un' ? { country: p.agg.country } : {}),
          role: p.role,
          rating,
          ...(photoOf.has(p.agg.playerId) ? { photo: photoOf.get(p.agg.playerId) } : {}),
          ...(iglName && p.agg.name.toLowerCase() === iglName.toLowerCase() ? { igl: true } : {}),
          stats: {
            r: Number(p.r.toFixed(2)),
            ...(p.agg.samples.some(s => s.rating === null && s.rounds > 0) && { estimated: true }),
            acs: Math.round(p.acs), rounds: p.agg.rounds, agents: p.agents,
          },
        }
      }),
    }
  }).sort((a, b) => a.year - b.year || a.team.localeCompare(b.team))

  const saveTeams = () => writeFileSync(OUT, JSON.stringify(teams, null, 1) + '\n')
  if (process.argv.includes('--teams-only')) {
    if (!CHECK_ONLY) saveTeams()
    return
  }

  // ── Time atual de cada jogador, lido do perfil no vlr.gg ──
  {
    const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
    // nome do vlr.gg ou nome curto -> time mais recente com esse nome na base
    const known = new Map<string, (typeof teams)[number]>()
    for (const t of teams) {
      const raw = built.find((b) => b.ty.key === t.id)!.ty.name
      for (const n of [raw, t.team]) known.set(norm(n), t)
    }
    for (const [raw, meta] of Object.entries(ov.teams)) {
      const t = known.get(norm(meta.rename ?? raw))
      if (t) known.set(norm(raw), t)
    }
    const ids = [...new Set(teams.flatMap((t) => t.players.map((p) => p.id)))]
    console.log(`\n▸ Time atual de ${ids.length} jogadores`)
    const players: Record<string, { team: string; region?: Region; logo?: string; status?: TeamStatus } | null> = {}
    const past: Record<string, string[]> = {}
    const agents: Record<string, [string, number][]> = {}
    const careerRoles: Record<string, Partial<Record<Role, number>>> = {}
    let oldest = Date.now()
    let failed = 0
    for (const id of ids) {
      const url = `https://www.vlr.gg/player/${id}`
      try {
        // O perfil de carreira inclui os mesmos times do perfil padrão.
        // Reutiliza o slug em cache para baixar uma página por jogador.
        const cached = cacheFile(url)
        const profile = existsSync(cached) ? readFileSync(cached, 'utf8') : await get(url)
        const nick = profile.match(new RegExp(`href="/player/${id}/([^/"]+)/\\?timespan=all"`))?.[1]
        const careerUrl = `${url}/${nick ? nick + '/' : ''}?timespan=all`
        const html = await get(careerUrl, REFRESH_PLAYERS)
        if (!html.includes('Past Teams') && !html.includes('Current Teams') && !html.includes('Event Placements')) {
          throw new Error('perfil incompleto')
        }
        const cur = parseCurrentTeam(html)
        const pastNames = [...new Set(parsePastTeams(html).map((n) => known.get(norm(n))?.team ?? n))]
        if (pastNames.length) past[id] = pastNames
        const usage = parseAgentUsage(html)
        if (usage.length) {
          agents[id] = usage.slice(0, 5).map(({ agent, percent }) => [agent, percent])
          const roles: Partial<Record<Role, number>> = {}
          for (const { agent, maps } of usage) {
            const role = AGENT_ROLE[agent]
            if (role) roles[role] = (roles[role] ?? 0) + maps
          }
          if (Object.keys(roles).length) careerRoles[id] = roles
        }
        oldest = Math.min(oldest, statSync(cacheFile(careerUrl)).mtimeMs)
        if (!cur) { players[id] = null; continue }
        const match = known.get(norm(cur.name))
        let logo = match?.logo
        if (!logo && cur.logo) {
          const rel = `img/teams/${cur.logo.split('/').pop()!.replace(/\.\w+$/, '')}.webp`
          if (existsSync(join(ROOT, 'public', rel)) || (!NO_IMAGES && (await saveThumb(cur.logo, join(ROOT, 'public', rel), 'logo')))) logo = rel
        }
        players[id] = { team: match?.team ?? cur.name, ...(match ? { region: match.region } : {}), ...(logo ? { logo } : {}), ...(cur.status ? { status: cur.status } : {}) }
      } catch (e) {
        if (STRICT) throw e
        failed++
        warnings.push(`time atual do jogador ${id}: ${(e as Error).message}`)
      }
    }
    const updated = new Date(oldest).toISOString().slice(0, 10)
    if (STRICT) {
      const previous = JSON.parse(readFileSync(OUT, 'utf8')) as typeof teams
      const current = JSON.parse(readFileSync(OUT_CURRENT, 'utf8'))
      validateUpdate(previous, teams, current, { players, agents, careerRoles })
    }
    if (CHECK_ONLY) {
      if (failed) throw new Error('Perfis incompletos')
      console.log('Validação concluída sem gravar a base.')
      return
    }
    if (!failed) {
      saveTeams()
      writeFileSync(OUT_CURRENT, JSON.stringify({ updated, players, past, agents, careerRoles }, null, 1) + '\n')
    }
    const withTeam = Object.values(players).filter(Boolean).length
    if (!failed) console.log(`✔ ${withTeam} com time, ${ids.length - withTeam} sem time (perfis de ${updated}) em ${OUT_CURRENT}`)
    else {
      console.error(`Perfis incompletos (${failed}/${ids.length}). Base anterior preservada em ${OUT_CURRENT}.`)
      process.exitCode = 1
    }
  }
  if (!process.exitCode) console.log(`\n✔ ${teams.length} times-temporada gravados em ${OUT}`)
  if (warnings.length) {
    console.log(`\n⚠ ${warnings.length} avisos:`)
    for (const w of [...new Set(warnings)]) console.log('  - ' + w)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
