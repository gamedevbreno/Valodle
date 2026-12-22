export type Role = 'duelist' | 'initiator' | 'controller' | 'sentinel' | 'flex'

export const ROLES: Role[] = ['duelist', 'initiator', 'controller', 'sentinel', 'flex']

export const ROLE_LABEL: Record<Role, string> = {
  duelist: 'Duelista',
  initiator: 'Iniciador',
  controller: 'Controlador',
  sentinel: 'Sentinela',
  flex: 'Flex',
}

export const ROLE_ICON: Record<Role, string> = {
  duelist: '⚔',
  initiator: '◎',
  controller: '☁',
  sentinel: '⛨',
  flex: '✦',
}

export type Region = 'Americas' | 'EMEA' | 'Pacific' | 'China'

export interface PlayerStats {
  /** rating do vlr.gg no(s) evento(s) do ano */
  r: number
  /** Inclui eventos sem rating no VLR, estimados pelo ACS da função. */
  estimated?: boolean
  acs: number
  rounds: number
  /** agentes mais jogados */
  agents: string[]
}

export interface Player {
  /** id do jogador no vlr.gg */
  id?: string
  name: string
  /** miniatura em public/ (caminho relativo à base do site) */
  photo?: string
  role: Role
  /** 0–100, escondido durante o draft */
  rating: number
  /** código do país no vlr.gg (ex.: br) */
  country?: string
  igl?: boolean
  stats?: PlayerStats
}

export interface TeamSeason {
  id: string
  team: string
  tag: string
  year: number
  region: Region
  color: string
  /** logo em public/ (caminho relativo à base do site) */
  logo?: string
  /** eventos internacionais disputados naquele ano */
  events?: string[]
  /** títulos internacionais conquistados naquele ano */
  titles?: string[]
  /** não sabemos quem era o IGL (diferente de saber que o time jogava sem um) */
  iglUnknown?: boolean
  players: Player[]
}

/** Time de hoje do jogador, tirado do perfil dele no vlr.gg */
export interface CurrentTeam {
  team: string
  /** só quando o time está na base */
  region?: Region
  logo?: string
  status?: 'inativo' | 'técnico'
}

/** Um jogador já escalado, ligado à temporada de onde veio */
export interface Pick {
  player: Player
  team: TeamSeason
  slot: Role
}
