const regionNames = (() => {
  try {
    return new Intl.DisplayNames(['pt-BR'], { type: 'region' })
  } catch {
    return null
  }
})()

export function countryName(code?: string) {
  if (!code) return '?'
  const up = code.toUpperCase()
  try {
    return regionNames?.of(up) ?? up
  } catch {
    return up
  }
}

const AGENT_NAMES: Record<string, string> = { kayo: 'KAY/O' }
export const agentName = (a: string) => AGENT_NAMES[a] ?? a[0].toUpperCase() + a.slice(1)
