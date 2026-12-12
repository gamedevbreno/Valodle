import type { TeamSeason } from '../game/types'
import data from './teams.json'

/*
 * Gerado por `npm run data` (scripts/build-data.ts) a partir das páginas de
 * eventos do vlr.gg: Masters e Champions de 2021 a 2026.
 * IGLs, cores e nomes curtos vêm de scripts/data/overrides.json.
 */
export const TEAMS = data as TeamSeason[]
