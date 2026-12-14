import { useState } from 'react'
import type { CSSProperties } from 'react'
import type { Player, TeamSeason } from '../game/types'

export const asset = (rel: string) => import.meta.env.BASE_URL + rel

const teamVar = (color: string) => ({ ['--team' as string]: color }) as CSSProperties

/** Foto do jogador; sem foto (ou se falhar), a inicial na cor do time. */
export function Avatar({ player, color, size = 'md' }: { player: Player; color: string; size?: 'sm' | 'md' }) {
  const [broken, setBroken] = useState(false)
  const showPhoto = player.photo && !broken
  return (
    <span className={`avatar ${size} ${showPhoto ? 'has-photo' : ''}`} style={teamVar(color)}>
      {showPhoto ? (
        <img src={asset(player.photo!)} alt="" loading="lazy" onError={() => setBroken(true)} />
      ) : (
        player.name[0].toUpperCase()
      )}
    </span>
  )
}

/** Logo do time; sem logo, a sigla no bloco colorido. */
export function TeamBadge({ team, small }: { team: TeamSeason; small?: boolean }) {
  const [broken, setBroken] = useState(false)
  if (team.logo && !broken) {
    return (
      <span className={`team-logo ${small ? 'small' : ''}`} style={teamVar(team.color)} title={team.tag}>
        <img src={asset(team.logo)} alt={team.tag} loading="lazy" onError={() => setBroken(true)} />
      </span>
    )
  }
  return <span className={`tag ${small ? 'small' : ''}`} style={teamVar(team.color)}>{team.tag}</span>
}
