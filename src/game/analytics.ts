/**
 * Contador de visitas (GoatCounter, sem cookies). O script em index.html conta a
 * abertura do site; aqui contamos cada modo como uma página, pra saber o que é jogado.
 * Em localhost o GoatCounter não conta nada.
 */
declare global {
  interface Window {
    goatcounter?: { count: (opts: { path: string; title?: string; event?: boolean }) => void }
  }
}

export function trackMode(path: string, title: string) {
  window.goatcounter?.count({ path, title })
}
