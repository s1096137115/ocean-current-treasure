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
  storm: ['M9 18a6 6 0 0 1 .6-11.9 8 8 0 0 1 14.6 2.2A5 5 0 0 1 24 18', 'M17 13l-4 7h6l-4 8', 'M8 22l-2 5M25 22l-2 5'],
  reef: ['M5 22l5-12 4 6 4-10 9 16', 'M2 26q3.5-3 7 0t7 0 7 0 7 0'],
  whirl: ['M14 16a2 2 0 1 1 4 0a5 5 0 1 1-10 0a8 8 0 1 1 16 0a11 11 0 0 1-11 11'],
  pirate: [
    'M7 14a9 9 0 0 1 18 0c0 4-2 5-4 6v4H11v-4c-2-1-4-2-4-6z',
    'M10.7 14.5a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0M17.7 14.5a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0',
    'M14.5 24v-3M17.5 24v-3M4 27l4 2M28 27l-4 2',
  ],
  iceberg: ['M7 17l6-12 5 5 7 7', 'M2 17h28', 'M7 21l5 8 7-1 6-7', 'M13 5l1 7 4-2'],
}

const strokeProps = {
  viewBox: '0 0 32 32',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

export function HazardIcon({ kind }: { kind: HazardKind }) {
  return (
    <svg {...strokeProps}>
      {HAZARD_PATHS[kind].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

/** 漂流瓶：瓶裡裝著一顆水滴 */
export function BottleIcon() {
  return (
    <svg {...strokeProps}>
      <path d="M13 3h6M14 3v7c-3 1.5-4 3.5-4 6v10a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V16c0-2.5-1-4.5-4-6V3" />
      <path d="M16 16c0 0-3 3.4-3 5.4a3 3 0 0 0 6 0c0-2-3-5.4-3-5.4z" />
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
