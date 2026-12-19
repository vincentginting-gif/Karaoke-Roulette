interface LogoProps {
  className?: string
}

/**
 * App-Logo: weißes Mikrofon in einem Roulette-Ring (acht Segmente) auf
 * einer pinken App-Icon-Fläche. Bewusst flach und schlicht – ohne Leuchten.
 */
export function Logo({ className }: LogoProps) {
  return (
    <svg className={`logo ${className ?? ''}`} viewBox="0 0 100 100" role="img" aria-label="Karaoke Roulette">
      <rect width="100" height="100" rx="23" fill="#D81B60" />
      <g fill="none" stroke="#fff" strokeLinecap="round">
        <circle cx="50" cy="50" r="33" strokeWidth="6" strokeDasharray="17.9 8" transform="rotate(-78 50 50)" />
        <path d="M38 50a12 12 0 0 0 24 0" strokeWidth="4.5" />
        <path d="M50 62v8M43 70h14" strokeWidth="4.5" />
      </g>
      <rect x="44" y="28" width="12" height="25" rx="6" fill="#fff" />
    </svg>
  )
}
