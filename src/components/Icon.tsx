const icons = {
  arrow: <path d="M3 12h17m-7-7 7 7-7 7" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.3 9a2.74 2.74 0 1 1 4.3 2.3Q12 12.3 12 14m0 3h.01" /></>,
  stats: <path d="M4 20V10h3v10zm6.5 0V4h3v16zm6.5 0v-7h3v7z" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  trophy: <path d="M6.5 3h11v5c0 4-2.6 7-5.5 7s-5.5-3-5.5-7zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-4 1h8" />,
  play: <path fill="currentColor" stroke="none" d="M5 3a1 1 0 0 1 1.5-.9l15 9a1 1 0 0 1 0 1.8l-15 9A1 1 0 0 1 5 21z" />,
}

export default function Icon({ name, size = 20 }: { name: keyof typeof icons; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[name]}
    </svg>
  )
}
