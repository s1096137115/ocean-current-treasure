import type { HazardKind } from '../core'

export function Drop({ className = 'p' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="16" height="16">
      <path d="M12 2.5C12 2.5 4.8 10.6 4.8 15.2a7.2 7.2 0 0 0 14.4 0C19.2 10.6 12 2.5 12 2.5z" fill="#bfeaff" stroke="#6fbfe0" strokeWidth="1.5" strokeLinejoin="round" />
      <ellipse cx="9.4" cy="14.6" rx="1.7" ry="2.6" fill="#fff" opacity=".85" />
    </svg>
  )
}

const HAZARD_PATHS: Record<HazardKind, string[]> = {
  jelly: ['M5 17a11 11 0 0 1 22 0z', 'M9 17c0 4-2 6 0 10M14 17c0 4 2 7 0 11M18 17c0 4-2 7 0 11M23 17c0 4 2 6 0 10'],
  shark: ['M3 24c7-1 11-12 15-18 0 7 3 13 11 18z', 'M3 28h26'],
  swirl: ['M14 16a2 2 0 1 1 4 0a5 5 0 1 1-10 0a8 8 0 1 1 16 0a11 11 0 0 1-11 11'],
  air: ['M13 3h6M16 3v4M14 22h4'],
  wreck: ['M3 27h26M7 27l7-15M26 27l-9-18M9 10l15 6'],
}

export function HazardIcon({ kind }: { kind: HazardKind }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {kind === 'air' && <rect x="10" y="7" width="12" height="22" rx="6" />}
      {HAZARD_PATHS[kind].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

export function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 9l7 7 7-7" />
    </svg>
  )
}

export function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  )
}
