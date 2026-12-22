import pools from '../data/daily-pools.json'

/** Cada lista publicada mantém seus IDs e sua ordem. Novas listas entram por data. */
export function dailyCatalog<T>(mode: keyof typeof pools, items: T[], id: (item: T) => string) {
  const byId = new Map(items.map((item) => [id(item), item]))
  const editions = pools[mode].map(({ from, ids }) => ({
    from,
    items: ids.map((key) => {
      const item = byId.get(key)
      if (item === undefined) throw new Error(`Item do calendario ausente (${mode}): ${key}`)
      return item
    }),
  })).reverse()
  return (date: string) => editions.find(({ from }) => from <= date)!.items
}
