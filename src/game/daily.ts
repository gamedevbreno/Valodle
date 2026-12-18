import { useEffect, useState } from 'react'
import { today } from './players'

interface Save {
  date: string
  guesses: string[]
  wins: number
  streak: number
  best: number
  /** último dia vencido, pra saber se a sequência continua */
  lastWin?: string
}

function load(saveKey: string): Save {
  const empty: Save = { date: today(), guesses: [], wins: 0, streak: 0, best: 0 }
  try {
    const s = { ...empty, ...JSON.parse(localStorage.getItem(saveKey) ?? '{}') } as Save
    return s.date === today() ? s : { ...s, date: today(), guesses: [] }
  } catch {
    return empty
  }
}

const yesterday = () => {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return today(d)
}

/** Número do desafio: `launch` (AAAA-MM-DD) é o dia 1. */
export function dayNumber(date: string, launch: string) {
  const time = (s: string) => {
    const [y, m, d] = s.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return (time(date) - time(launch)) / 86_400_000 + 1
}

/** Ordem sorteada de cada volta: nada repete até tudo ter saído. */
function cycleOrder<T>(items: T[], name: string, cycle: number): T[] {
  let seed = 2166136261
  for (const c of `valodle:${name}:${cycle}`) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619)
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const order = [...items]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const tmp = order[i]
    order[i] = order[j]
    order[j] = tmp
  }
  return order
}

/** Item do dia número `day` (começa em 1), igual pra todo mundo. */
export function dailyPick<T>(items: T[], name: string, day: number): T {
  const n = items.length
  const i = day - 1
  return cycleOrder(items, name, Math.floor(i / n))[((i % n) + n) % n]
}

export function randomPick<T>(items: T[], not?: T): T {
  const pool = items.filter((x) => x !== not)
  return pool[Math.floor(Math.random() * pool.length)]
}

/** Progresso de um modo diário (salvo no navegador) e do treino (não salvo). */
export function useDaily<T extends { key: string }, A extends T = T>({ saveKey, items, daily, random }: {
  saveKey: string
  items: Map<string, T>
  /** a resposta pode trazer mais dados que um palpite (ex.: o enigma do dia) */
  daily: (date: string) => A
  random: (not?: A) => A
}) {
  const [save, setSave] = useState<Save>(() => load(saveKey))
  const [practice, setPractice] = useState<{ answer: A; guesses: string[]; gaveUp?: boolean } | null>(null)

  useEffect(() => {
    localStorage.setItem(saveKey, JSON.stringify(save))
  }, [saveKey, save])

  const answer = practice?.answer ?? daily(save.date)
  const guesses = (practice?.guesses ?? save.guesses).map((k) => items.get(k)).filter((x): x is T => !!x)
  const won = guesses.some((g) => g.key === answer.key)

  function guess(x: T) {
    if (won || guesses.some((g) => g.key === x.key)) return
    if (practice) {
      setPractice({ ...practice, guesses: [...practice.guesses, x.key] })
      return
    }
    setSave((s) => {
      const next = { ...s, guesses: [...s.guesses, x.key] }
      if (x.key !== answer.key) return next
      const streak = s.lastWin === yesterday() ? s.streak + 1 : 1
      return { ...next, wins: s.wins + 1, streak, best: Math.max(s.best, streak), lastWin: s.date }
    })
  }

  return {
    save, answer, guesses, won, guess,
    practice: !!practice,
    gaveUp: !!practice?.gaveUp,
    playDaily: () => setPractice(null),
    playPractice: () => { if (!practice) setPractice({ answer: random(), guesses: [] }) },
    nextPractice: () => setPractice({ answer: random(answer), guesses: [] }),
    giveUp: practice ? () => setPractice({ ...practice, guesses: [...practice.guesses, answer.key], gaveUp: true }) : undefined,
  }
}
