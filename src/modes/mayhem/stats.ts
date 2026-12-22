export const STATS_KEY = 'valodle.mayhem.stats'

export interface Stats {
  played: number
  titles: number
  finals: number
}

export function loadStats(): Stats {
  try {
    return { played: 0, titles: 0, finals: 0, ...JSON.parse(localStorage.getItem(STATS_KEY) ?? '{}') }
  } catch {
    return { played: 0, titles: 0, finals: 0 }
  }
}
