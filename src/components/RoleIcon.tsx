import type { CSSProperties } from 'react'
import type { Role } from '../game/types'
import { asset } from './Media'

/** Símbolo oficial de cada função, na cor do texto. Flex não existe no jogo, então o ícone é nosso. */
export default function RoleIcon({ role, size = 18 }: { role: Role; size?: number }) {
  if (role === 'flex') {
    return (
      <svg className="role-icon" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 1 L15 9 L23 12 L15 15 L12 23 L9 15 L1 12 L9 9 Z" />
      </svg>
    )
  }
  const style = { width: size, height: size, ['--icon' as string]: `url("${asset(`img/roles/${role}.png`)}")` } as CSSProperties
  return <span className="role-icon" style={style} aria-hidden />
}
