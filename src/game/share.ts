/** Endereço do site (no GitHub Pages inclui o /Valodle/). */
export const SITE_URL = new URL(import.meta.env.BASE_URL, window.location.origin).href

/**
 * No celular abre o menu de compartilhar do sistema; no computador (ou se o menu
 * não existir) copia o texto. Devolve 'copied' quando copiou.
 */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'failed'> {
  const full = `${text}\n${SITE_URL}`
  const touch = window.matchMedia('(pointer: coarse)').matches
  if (touch && navigator.share) {
    try {
      await navigator.share({ text: full })
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'shared'
    }
  }
  try {
    await navigator.clipboard.writeText(full)
    return 'copied'
  } catch {
    return 'failed'
  }
}
