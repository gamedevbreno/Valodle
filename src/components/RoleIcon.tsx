import type { Role } from '../game/types'

/** Ícones geométricos próprios para cada função. */
export default function RoleIcon({ role, size = 18 }: { role: Role; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  switch (role) {
    case 'duelist':
      return (
        <svg {...common}>
          <path d="M4 20 L14 10" />
          <path d="M12 4 L20 4 L20 12 L14 10 Z" fill="currentColor" />
          <path d="M5 15 L9 19" />
        </svg>
      )
    case 'initiator':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
          <path d="M12 1 V5 M12 19 V23 M1 12 H5 M19 12 H23" />
        </svg>
      )
    case 'controller':
      return (
        <svg {...common}>
          <circle cx="8" cy="13" r="5" fill="currentColor" fillOpacity=".25" />
          <circle cx="15" cy="10" r="6" />
          <path d="M3 20 H21" />
        </svg>
      )
    case 'sentinel':
      return (
        <svg {...common}>
          <path d="M12 2 L20 5 V11 C20 16 16.5 20 12 22 C7.5 20 4 16 4 11 V5 Z" />
          <path d="M12 7 V17 M8 11 H16" />
        </svg>
      )
    case 'flex':
      return (
        <svg {...common}>
          <path d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z" fill="currentColor" fillOpacity=".25" />
        </svg>
      )
  }
}
