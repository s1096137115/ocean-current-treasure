import { useEffect, useRef, useState, type ReactNode } from 'react'
import { others, me, type GameView, type HazardKind } from '../../core'
import { DROPS, HARBOR_OFF, useVoyage } from '../useVoyage'

/** 航線區上方的海面：每位玩家一艘船，帆的顏色和頭像相同。純裝飾，資訊仍以卡片與文字為準 */
export function VoyageScene({ s }: { s: GameView }) {
  return <SceneBox>{(W, H) => <Sea key={s.players.length} s={s} W={W} H={H} />}</SceneBox>
}

/** 量出可用大小，換算成畫面單位後才畫內容 */
export function SceneBox({ children }: { children: (W: number, H: number) => ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ W: number; H: number } | null>(null)

  // 畫面單位與 px 的比例主要跟著寬度，高度變動時只有天空變多或變少，船不會忽大忽小
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e.contentRect
      if (!w || h < 40) return setSize(null)
      const k = Math.min(Math.max(1, Math.min(1.5, w / 300)), h / 105)
      setSize({ W: Math.round(w / k), H: Math.round(h / k) })
    })
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])

  return (
    <div className="voyage" ref={box} aria-hidden="true">
      {size && children(size.W, size.H)}
    </div>
  )
}

const STARS = [
  [0.06, 0.2], [0.14, 0.42], [0.23, 0.12], [0.33, 0.3], [0.42, 0.1], [0.52, 0.26],
  [0.6, 0.08], [0.68, 0.36], [0.76, 0.5], [0.9, 0.44], [0.96, 0.14],
]

/** 海浪：左右各多畫一個週期，往左移一個週期後就能無縫重來 */
export function wave(W: number, y: number, amp: number, period: number) {
  let d = `M${-period} ${y}`
  for (let x = -period; x < W + period; x += period) d += `q${period / 4} ${-amp} ${period / 2} 0t${period / 2} 0`
  return `${d}V120H${-period}Z`
}

/** 海平面在畫面上的位置；海面內容都畫在以它為 y=0 的群組裡，往上為負 */
export const seaLevel = (H: number) => H - Math.min(64, H * 0.4)

function Sea({ s, W, H }: { s: GameView; W: number; H: number }) {
  const root = useRef<SVGSVGElement>(null)
  useVoyage(root, s, W)
  const level = seaLevel(H)
  const bottles = s.path.flatMap((c, i) => (c.type === 'bottle' ? [i] : []))

  return (
    <svg ref={root} viewBox={`0 0 ${W} ${H}`}>
      <Sky W={W} H={H} />
      <g transform={`translate(0 ${level})`}>
        <Isles W={W} />
        <path className="v-wave" data-period="70" data-time="9" d={wave(W, -3, 5, 70)} fill="#0f5068" />

        <g className="v-harbor" transform={`translate(${HARBOR_OFF} 0)`}>
          <Harbor />
        </g>
        {(Object.keys(HAZARD_ART) as HazardKind[]).map((k) => (
          <g key={k} data-hazard={k} style={{ visibility: 'hidden' }}>
            {/* 天空矮時把烏雲往下移，才不會被切掉 */}
            <g transform={`translate(0 ${k === 'storm' ? Math.max(0, 96 - level) : 0})`}>{HAZARD_ART[k]}</g>
          </g>
        ))}

        {others(s).map((p) => (
          <Boat key={p.id} id={p.id} color={p.color} scale={0.66} />
        ))}
        <path className="v-wave" data-period="90" data-time="7" d={wave(W, 5, 6, 90)} fill="#0c4459" />
        {bottles.map((i, n) => (
          <g key={i} data-bottle={i} transform={`translate(${W - 26 - n * 24} 2)`}>
            <g className="v-float">
              <Bottle />
            </g>
          </g>
        ))}
        <Boat id={me(s).id} color={me(s).color} scale={1.15} mine />
        <path className="v-wave" data-period="120" data-time="6" d={wave(W, 18, 7, 120)} fill="#0a394b" />
        <Drops />
      </g>
      <rect className="v-flash" width={W} height={H} fill="#eaf6f8" opacity="0" />
    </svg>
  )
}

export function Sky({ W, H }: { W: number; H: number }) {
  const level = seaLevel(H)
  return (
    <>
      <defs>
        <linearGradient id="vSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#061d2b" />
          <stop offset="1" stopColor="#155a73" />
        </linearGradient>
        <linearGradient id="vBeam">
          <stop offset="0" stopColor="#d8f4ff" stopOpacity=".5" />
          <stop offset="1" stopColor="#d8f4ff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#vSky)" />
      {STARS.map(([x, y], i) => (
        <circle key={i} className="v-star" cx={x * W} cy={y * level} r={i % 3 ? 0.8 : 1.3} fill="#dff3fa" />
      ))}
      <g transform={`translate(${W * 0.82} ${Math.max(18, level * 0.26)})`}>
        <circle r="17" fill="#bfe6f5" opacity=".1" />
        <circle r="10" fill="#dcf1f8" />
        <circle cx="-3" cy="-2" r="2" fill="#b5d6e2" />
        <circle cx="3" cy="3" r="1.4" fill="#b5d6e2" />
      </g>
    </>
  )
}

export function Isles({ W }: { W: number }) {
  return (
    <g className="v-isles" fill="#0d4458">
      {Array.from({ length: Math.ceil(W / 260) + 1 }, (_, i) => (
        <path key={i} transform={`translate(${i * 260} 0)`} d="M20 4q22-26 40-14t34 14zM150 4q12-14 26-8t24 8z" />
      ))}
    </g>
  )
}

export function Bottle() {
  return (
    <>
      <path d="M-3-15h6v5q5 2 5 8V7q0 3-3 3h-10q-3 0-3-3v-9q0-6 5-8z" fill="#a9eadb" fillOpacity=".75" stroke="#dffaf3" />
      <path d="M0-4q-4 5-4 7a4 4 0 0 0 8 0q0-2-4-7z" fill="#e6fbff" />
      <path d="M-2.5-18h5v3h-5z" fill="#c79a6b" />
    </>
  )
}

/** 平常藏著，播放水滴動畫時才出現 */
export function Drops() {
  return (
    <>
      {Array.from({ length: DROPS }, (_, i) => (
        <path
          key={i}
          className="v-drop"
          style={{ visibility: 'hidden' }}
          d="M0-7q-5 6-5 9a5 5 0 0 0 10 0q0-3-5-9z"
          fill="#bfeaff"
          stroke="#6fbfe0"
        />
      ))}
    </>
  )
}

/** 由外到內：位置（data-boat）→ 朝向 → 搖晃，各自獨立才能同時播放 */
export function Boat({ id, color, scale, mine = false }: { id: number; color: string; scale: number; mine?: boolean }) {
  return (
    <g data-boat={id} style={{ visibility: 'hidden' }}>
      <g data-face={id}>
        <g className="v-rock">
          <g transform={`scale(${scale})`}>
            <path d="M-20-7H21L14 8H-13Z" fill="#6b4632" />
            <path d="M-20-7H21l-1.5 3H-18.5Z" fill="#a8765a" />
            <path d="M0-7V-44" stroke="#d9c2ac" strokeWidth="2" />
            <path d="M2-41Q23-28 18-10H2Z" fill={color} />
            <path d="M-2-37L-16-10H-2Z" fill="#eaf6f8" opacity=".9" />
            {mine && <path d="M0-52l-13 4 13 4z" fill="#ff6a4d" />}
          </g>
        </g>
      </g>
    </g>
  )
}

export function Harbor() {
  return (
    <>
      <path className="v-beam" d="M24-62L150-84V-40Z" fill="url(#vBeam)" />
      <path d="M-20 20V-10Q10-22 40-12T72 20Z" fill="#092c3a" />
      <path d="M18-14L20.5-56H27.5L30-14Z" fill="#dbe8ec" />
      <path d="M19.3-36h9.4l.7 9H18.700z" fill="#ff6a4d" />
      <path d="M19-56h10v-9H19zM17-65h14l-7-6z" fill="#1c5569" />
      <circle cx="24" cy="-60" r="3" fill="#fff" />
      <path d="M40-12v-12l8-7 8 7v12zM-2-14v-10l8-6 8 6v10z" fill="#1c5569" />
      <path d="M46-22h4v5h-4zM4-23h4v5H4z" fill="#ffd9a0" />
      <path d="M50-4H92v4H50zM62 0v14M76 0v14M88 0v14" fill="#a8765a" stroke="#6b4632" strokeWidth="2" />
    </>
  )
}

export const HAZARD_ART: Record<HazardKind, ReactNode> = {
  storm: (
    <>
      <g stroke="#9fc3cc" strokeWidth="1.2" opacity=".7">
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${-66 + i * 10} ${-50 + (i % 3) * 14}l-5 16`} />
        ))}
      </g>
      <path d="M-74-58q-6-18 14-20 6-18 28-12 14-14 34-2 22-6 28 12 24-2 24 14 0 10-14 10h-100q-12 0-14-2z" fill="#314a56" />
      <path className="v-bolt" d="M6-60l-12 24h10l-8 24 22-32H8l8-16z" fill="#e8f8ff" />
    </>
  ),
  reef: (
    <>
      <path d="M-42 12l12-30 9 12 13-34 14 28 9-14 18 38z" fill="#2c3f48" />
      <path d="M-30-18l9 12-4 18h-9zM-8-40l14 28-6 24h-9z" fill="#4a626d" />
      <path d="M-46 4q8-7 16 0t16 0 16 0 16 0 16 0" fill="none" stroke="#dff3fa" strokeWidth="2" />
    </>
  ),
  whirl: (
    <g transform="translate(0 6) scale(1 .36)">
      <circle r="46" fill="#05202b" />
      <g className="v-spin" fill="none" stroke="#8fd3e6" strokeWidth="4" strokeLinecap="round">
        <path d="M44 0A44 44 0 0 1-40 14" />
        <path d="M-32-10A33 33 0 0 1 30-12" />
        <path d="M0 23A23 23 0 0 1-16-16" />
        <path d="M6-11A12 12 0 0 1 4 11" />
      </g>
    </g>
  ),
  pirate: (
    <>
      <path d="M-34-10H36L26 12H-24Z" fill="#241a1c" />
      <path d="M-34-10H36l-2 4h-66z" fill="#5a2f2b" />
      <path d="M-10-10V-62M14-10V-54" stroke="#6d5a55" strokeWidth="2.5" />
      <path d="M-26-54H6q-6 18 0 36H-26q6-18 0-36z" fill="#11181c" />
      <path d="M4-48H28q-5 14 0 28H4q5-14 0-28z" fill="#1d272c" />
      <path d="M-10-62l-14 4 14 5z" fill="#ff6a4d" />
      <path d="M-18-40l16 12M-2-40l-16 12" stroke="#dbe8ec" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  iceberg: (
    <>
      <path d="M-44 12l10-30 14-8 12-30 18 16 8 18 16 8 8 26z" fill="#d5eef6" />
      <path d="M-8-56l18 16 8 18-14 6-8 28h-10l4-32z" fill="#9ccbdc" />
    </>
  ),
}
