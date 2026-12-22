/**
 * No celular abre o menu de compartilhar do sistema; no computador (ou se o menu
 * não existir) copia o texto. Devolve 'copied' quando copiou.
 */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'failed'> {
  const siteUrl = new URL(import.meta.env.BASE_URL, window.location.origin).href
  const full = `${text}\n${siteUrl}`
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
