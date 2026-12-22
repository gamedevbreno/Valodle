import { useEffect, useState } from 'react'
import { nextMidnight, today } from './date'

interface Save {
  date: string
  guesses: string[]
  wins: number
  streak: number
  best: number
  /** último dia vencido, pra saber se a sequência continua */
  lastWin?: string
}

export function loadDaily(saveKey: string): Save {
  const empty: Save = { date: today(), guesses: [], wins: 0, streak: 0, best: 0 }
  try {
    const s = { ...empty, ...JSON.parse(localStorage.getItem(saveKey) ?? '{}') } as Save
    return rollDailySave(s, empty.date)
  } catch {
    return empty
  }
}

function previousDay(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return today(new Date(y, m - 1, d - 1))
}

export function rollDailySave(save: Save, date: string): Save {
  if (save.date === date) return save
  const streak = save.lastWin === previousDay(date) ? save.streak : 0
  return { ...save, date, guesses: [], streak }
}

export function recordDailyGuess(save: Save, date: string, key: string, answer: string): Save {
  if (save.date !== date || save.guesses.includes(key) || save.guesses.includes(answer)) return save
  const next = { ...save, guesses: [...save.guesses, key] }
  if (key !== answer) return next
  const streak = save.lastWin === previousDay(date) ? save.streak + 1 : 1
  return { ...next, wins: save.wins + 1, streak, best: Math.max(save.best, streak), lastWin: date }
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
  const [save, setSave] = useState<Save>(() => loadDaily(saveKey))
  const [practice, setPractice] = useState<{ answer: A; guesses: string[]; gaveUp?: boolean } | null>(null)

  useEffect(() => {
    let timer: number
    function refreshDate() {
      const now = new Date()
      setSave((s) => rollDailySave(s, today(now)))
      window.clearTimeout(timer)
      timer = window.setTimeout(refreshDate, nextMidnight(now).getTime() - now.getTime())
    }
    refreshDate()
    window.addEventListener('focus', refreshDate)
    document.addEventListener('visibilitychange', refreshDate)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', refreshDate)
      document.removeEventListener('visibilitychange', refreshDate)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(saveKey, JSON.stringify(save))
    } catch {
      // O desafio continua jogável quando o armazenamento local está indisponível.
    }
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
    const date = today()
    setSave((s) => date === save.date
      ? recordDailyGuess(s, date, x.key, answer.key)
      : rollDailySave(s, date))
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
