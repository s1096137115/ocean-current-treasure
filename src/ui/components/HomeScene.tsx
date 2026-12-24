import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { BOTS, ME } from '../../core'
import { HARBOR_OFF, collectDrops, reduced, useSeaLoops } from '../useVoyage'
import { Boat, Bottle, Drops, HAZARD_ART, Harbor, Isles, SceneBox, Sky, seaLevel, wave } from './VoyageScene'

/** 首頁的海面：從港口出航，之後一路經過漂流瓶、水滴、冰山與海盜船，循環播放。純裝飾 */
export function HomeScene() {
  return <SceneBox>{(W, H) => <HomeSea W={W} H={H} />}</SceneBox>
}

const CREW = [
  { id: 0, color: ME.color, dx: 0, y: 12, scale: 1.15 },
  { id: 1, color: BOTS[0].color, dx: -50, y: 1, scale: 0.66 },
  { id: 2, color: BOTS[2].color, dx: 50, y: -2, scale: 0.66 },
]

function HomeSea({ W, H }: { W: number; H: number }) {
  const root = useRef<SVGSVGElement>(null)
  useSeaLoops(root)
  const cx = W * 0.46

  useLayoutEffect(() => {
    const boats = CREW.map((c) => `[data-boat="${c.id}"]`)
    const ctx = gsap.context(() => {
      if (reduced()) {
        CREW.forEach((c, i) => gsap.set(boats[i], { x: cx + c.dx, y: c.y, autoAlpha: 1 }))
        gsap.set('.v-harbor', { x: 0 })
        return
      }
      const intro = gsap.timeline()
      intro.set('.v-harbor', { x: 0 }, 0)
      CREW.forEach((c, i) => {
        intro.set(boats[i], { x: 74 + c.dx * 0.3, y: c.y, autoAlpha: 1 }, 0)
        intro.to(boats[i], { x: cx + c.dx, duration: 3.4, ease: 'power1.inOut' }, 0.5 + i * 0.15)
      })
      intro.to('.v-harbor', { x: HARBOR_OFF, duration: 4, ease: 'power1.in' }, 1.6)

      const drift = (q: string, at: number, seconds: number) =>
        trip.fromTo(q, { x: W + 70, autoAlpha: 1 }, { x: -80, duration: seconds, ease: 'none' }, at)
      const trip = gsap.timeline({ delay: 4.6, repeat: -1 })
      drift('.h-bottle', 0, 11)
      // 每次循環重新算，水滴的落點才不會每輪都一樣
      trip.call(() => ctx.add(() => leap()), [], 6)
      drift('[data-hazard="iceberg"]', 8, 15)
      trip.call(() => ctx.add(() => leap()), [], 17)
      drift('[data-hazard="pirate"]', 21, 10)
      trip.to({}, { duration: 2 })
      const leap = () => {
        const t = gsap.timeline()
        collectDrops(t, root.current!, 9, CREW.map((c) => ({ x: cx + c.dx, y: c.y })), W)
      }
      gsap.fromTo('.v-float', { rotation: -14, y: 2, svgOrigin: '0 0' }, { rotation: 12, y: -2, duration: 1.5, ease: 'sine.inOut', repeat: -1, yoyo: true })
    }, root)
    return () => ctx.revert()
  }, [W, cx])

  return (
    <svg ref={root} viewBox={`0 0 ${W} ${H}`}>
      <Sky W={W} H={H} />
      <g transform={`translate(0 ${seaLevel(H)})`}>
        <Isles W={W} />
        <path className="v-wave" data-period="70" data-time="9" d={wave(W, -3, 5, 70)} fill="#0f5068" />
        <g className="v-harbor">
          <Harbor />
        </g>
        {(['iceberg', 'pirate'] as const).map((k) => (
          <g key={k} data-hazard={k} style={{ visibility: 'hidden' }}>
            <g transform="scale(.8)">{HAZARD_ART[k]}</g>
          </g>
        ))}
        {CREW.slice(1).map((c) => (
          <Boat key={c.id} {...c} />
        ))}
        <path className="v-wave" data-period="90" data-time="7" d={wave(W, 5, 6, 90)} fill="#0c4459" />
        <Boat {...CREW[0]} mine />
        <g className="h-bottle" style={{ visibility: 'hidden' }}>
          <g transform="translate(0 12)">
            <g className="v-float">
              <Bottle />
            </g>
          </g>
        </g>
        <path className="v-wave" data-period="120" data-time="6" d={wave(W, 18, 7, 120)} fill="#0a394b" />
        <Drops />
      </g>
    </svg>
  )
}
