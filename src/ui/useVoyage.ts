// 海面動畫（GSAP）：把遊戲階段的變化轉成船隊的動作。只讀 GameView，不影響規則與計時。
// 各段長度配合 flow/engine.ts 的節奏：出航 2800ms、翻牌 1000ms、爆掉 2200ms、揭曉＋結算 2900ms。

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import gsap from 'gsap'
import { others, type GameView, type HazardKind, type PlayerView } from '../core'

/** 水滴動畫用的圖形數量；面額更大時也只飛這麼多顆 */
export const DROPS = 12
/** 港口移出畫面左側的位置 */
export const HARBOR_OFF = -170
/** 碼頭末端，返航的船停在這裡 */
const DOCK_X = 78

export const reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches

const fleetX = (W: number) => W * 0.46

/** 自己在中間前排，其他人依座位分列左右後排 */
function slots(s: GameView, W: number) {
  const cx = fleetX(W)
  const list = others(s)
  const left = Math.floor(list.length / 2)
  const gap = Math.min(32, (cx - 46) / Math.max(1, list.length - left - 1))
  const at = new Map([[s.myId, { x: cx, y: 12 }]])
  list.forEach((p, i) => {
    const n = i < left ? i - left : i - left + 1
    at.set(p.id, { x: cx + Math.sign(n) * (30 + (Math.abs(n) - 1) * gap), y: n % 2 ? 2 : -2 })
  })
  return at
}

/** 一直在動的部分：海浪、遠島、船身搖晃、星光、燈塔、漩渦。首頁與對局共用；回傳的時間軸可調海浪快慢 */
export function useSeaLoops(root: RefObject<SVGSVGElement | null>) {
  const world = useRef<gsap.core.Timeline | null>(null)
  useLayoutEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      const t = gsap.timeline()
      gsap.utils.toArray<SVGElement>('.v-wave').forEach((el) => {
        t.to(el, { x: -Number(el.dataset.period), duration: Number(el.dataset.time), ease: 'none', repeat: -1 }, 0)
      })
      t.to('.v-isles', { x: -260, duration: 90, ease: 'none', repeat: -1 }, 0)
      world.current = t
      gsap.utils.toArray<SVGElement>('.v-rock').forEach((el, i) => {
        gsap.fromTo(
          el,
          { rotation: -3.5, y: 1.5, svgOrigin: '0 0' },
          { rotation: 3.5, y: -1.5, duration: 1.3 + (i % 3) * 0.2, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: -i * 0.37 },
        )
      })
      gsap.to('.v-star', { opacity: 0.25, duration: 1.6, ease: 'sine.inOut', repeat: -1, yoyo: true, stagger: 0.3 })
      gsap.fromTo('.v-beam', { rotation: -7, svgOrigin: '24 -60' }, { rotation: 9, duration: 2.4, ease: 'sine.inOut', repeat: -1, yoyo: true })
      // 首頁沒有漩渦
      gsap.utils.toArray('.v-spin').forEach((el) => {
        gsap.to(el as SVGElement, { rotation: 360, svgOrigin: '0 0', duration: 1.6, ease: 'none', repeat: -1 })
      })
    }, root)
    return () => {
      ctx.revert()
      world.current = null
    }
  }, [root])
  return world
}

export function useVoyage(root: RefObject<SVGSVGElement | null>, s: GameView, W: number) {
  const world = useSeaLoops(root)
  const act = useRef<gsap.core.Timeline | null>(null)
  const played = useRef('')

  // 新出現的漂流瓶從右邊漂進來，之後留在船隊旁邊
  const bottleCount = s.path.filter((c) => c.type === 'bottle').length
  useLayoutEffect(() => {
    if (!bottleCount || reduced()) return
    const el = [...root.current!.querySelectorAll('.v-float')].at(-1)!
    const t = gsap
      .timeline()
      .fromTo(el, { x: 90 }, { x: 0, duration: 1.1, ease: 'power2.out' }, 0)
      .fromTo(el, { rotation: -14, y: 2, svgOrigin: '0 0' }, { rotation: 12, y: -2, duration: 1.5, ease: 'sine.inOut', repeat: -1, yoyo: true }, 0)
    return () => {
      t.kill()
    }
  }, [root, bottleCount])

  // 船頭方向：選返航就轉向。揭曉前 GameView 只有自己的選擇，不會洩漏別人的
  const facing = s.players.map((p) => (p.choice === 'back' && s.phase !== 'flip' ? -1 : 1)).join()
  useLayoutEffect(() => {
    facing.split(',').forEach((f, id) => {
      gsap.to(root.current!.querySelector(`[data-face="${id}"]`), {
        scaleX: Number(f),
        svgOrigin: '0 0',
        duration: reduced() ? 0 : 0.45,
        ease: 'power2.inOut',
      })
    })
  }, [root, facing])

  // 階段變化時演一段
  useLayoutEffect(() => {
    const $ = <T extends Element = SVGElement>(q: string) => root.current!.querySelector<T>(q)!
    const boat = (p: PlayerView) => $(`[data-boat="${p.id}"]`)
    /** 翻覆轉的是內層：外層帶著位移，轉軸會跑掉 */
    const hull = (p: PlayerView) => $(`[data-face="${p.id}"]`)
    const speed = (v: number) => {
      if (world.current) gsap.to(world.current, { timeScale: v, duration: 0.5, overwrite: true })
    }
    const moment = `${s.round}/${s.path.length}/${s.phase}`
    if (played.current === moment) {
      // 只是寬度變了：不重演，正在演的也不打斷，船等下一段再歸位
      if (act.current?.isActive()) return
      slots(s, W).forEach((pos, id) => gsap.set($(`[data-boat="${id}"]`), pos))
      return
    }
    played.current = moment
    if (s.phase === 'decide') return speed(0.8)
    if (s.phase === 'settle') return // 返航的船在揭曉時就出發，讓它繼續走完

    act.current?.progress(1)
    const t = gsap.timeline()
    act.current = t
    const at = slots(s, W)
    const sailing = s.players.filter((p) => p.diving)
    const card = s.path.at(-1)

    const goHome = (list: PlayerView[]) => {
      if (!list.length) return
      t.to($('.v-harbor'), { x: 0, duration: 0.7, ease: 'power2.out' }, 0)
      list.forEach((p, i) => {
        t.to(boat(p), { x: DOCK_X, y: 4, duration: 1.7, ease: 'power1.inOut' }, 0.45 + i * 0.1)
        t.to(boat(p), { autoAlpha: 0, duration: 0.25 }, 1.95 + i * 0.1)
      })
    }

    if (s.phase === 'flip' && !card) {
      // 新的一輪：全員從碼頭出航
      speed(2)
      t.set($('.v-harbor'), { x: 0 }, 0)
      s.players.forEach((p, i) => {
        t.set(boat(p), { x: DOCK_X - 10, y: at.get(p.id)!.y, autoAlpha: 0 }, 0)
        t.set(hull(p), { rotation: 0 }, 0)
        t.to(boat(p), { autoAlpha: 1, duration: 0.2 }, i * 0.06)
        t.to(boat(p), { x: at.get(p.id)!.x, duration: 1.7, ease: 'power2.inOut' }, 0.2 + i * 0.06)
      })
      t.to($('.v-harbor'), { x: HARBOR_OFF, duration: 1.4, ease: 'power1.in' }, 0.8)
    } else {
      // 先回到這個階段該有的樣子，中途才加入畫面或漏掉一段時也不會錯位
      s.players.forEach((p) => {
        t.set(hull(p), { rotation: 0 }, 0)
        if (p.diving) t.set(boat(p), { ...at.get(p.id)!, autoAlpha: 1 }, 0)
        else t.set(boat(p), { autoAlpha: 0 }, 0)
      })
    }

    if (card && (s.phase === 'flip' || s.phase === 'bust')) t.to($('.v-harbor'), { x: HARBOR_OFF, duration: 0.7, ease: 'power1.in' }, 0)

    if (s.phase === 'flip' && card) {
      speed(3)
      if (card.type === 'treasure') collectDrops(t, root.current!, card.value, sailing.map((p) => at.get(p.id)!), W)
      if (card.type === 'hazard') passHazard(t, root.current!, card.hazard, W)
    } else if (s.phase === 'bust' && card?.type === 'hazard') {
      speed(0.3)
      hitHazard(t, root.current!, card.hazard, sailing.map((p) => [boat(p), hull(p)]), W)
    } else if (s.phase === 'reveal') {
      speed(1)
      goHome(sailing.filter((p) => p.choice === 'back'))
    } else if (s.phase === 'end') {
      speed(0.6)
      if (s.path.some((c) => c.type === 'hazard' && c.bust)) t.set(sailing.map(boat), { autoAlpha: 0 }, 0)
      else goHome(sailing)
    }

    if (reduced()) t.progress(1)
    // s 每秒都會更新，只在階段、輪次、翻牌或寬度改變時才演
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, s.round, s.phase, s.path.length, W])

  useEffect(
    () => () => {
      act.current?.kill()
      played.current = ''
    },
    [],
  )
}

/** 水滴從海面躍出，輪流落到還在海上的船 */
export function collectDrops(t: gsap.core.Timeline, root: Element, value: number, boats: Array<{ x: number; y: number }>, W: number) {
  const drops = [...root.querySelectorAll('.v-drop')].slice(0, value)
  drops.forEach((el, i) => {
    const to = boats[i % boats.length]
    const x = W * 0.84 + gsap.utils.random(-22, 22)
    const start = 0.1 + i * 0.05
    t.set(el, { x, y: 14, scale: 0.6, svgOrigin: '0 0', autoAlpha: 1 }, start)
    t.to(el, { x: to.x, duration: 0.85, ease: 'none' }, start)
    t.to(el, { y: gsap.utils.random(-62, -44), scale: 1.1, duration: 0.4, ease: 'power2.out' }, start)
    t.to(el, { y: to.y - 8, scale: 0.7, duration: 0.45, ease: 'power2.in' }, start + 0.4)
    t.set(el, { autoAlpha: 0 }, start + 0.85)
  })
}

function lightning(t: gsap.core.Timeline, root: Element, at: number) {
  t.fromTo(root.querySelector('.v-bolt'), { opacity: 0 }, { opacity: 1, duration: 0.06, repeat: 3, yoyo: true }, at)
  t.fromTo(root.querySelector('.v-flash'), { opacity: 0.3 }, { opacity: 0, duration: 0.35 }, at)
}

/** 第一次遇到：從旁邊經過，有驚無險 */
function passHazard(t: gsap.core.Timeline, root: Element, kind: HazardKind, W: number) {
  const el = root.querySelector(`[data-hazard="${kind}"]`)
  if (kind === 'storm') {
    t.fromTo(el, { x: fleetX(W), y: -40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, ease: 'power2.out' }, 0)
    lightning(t, root, 0.55)
    t.to(el, { x: -90, autoAlpha: 0, duration: 0.8, ease: 'power1.in' }, 1.2)
    return
  }
  t.fromTo(el, { x: W + 60, y: 0, autoAlpha: 1 }, { x: W * 0.8, duration: 0.6, ease: 'power2.out' }, 0)
  t.to(el, { x: -70, duration: 1, ease: 'power1.in' }, 1)
  t.set(el, { autoAlpha: 0 }, 2)
}

/** 第二次遇到：撞上船隊，還在海上的船翻覆 */
function hitHazard(t: gsap.core.Timeline, root: Element, kind: HazardKind, boats: Element[][], W: number) {
  const el = root.querySelector(`[data-hazard="${kind}"]`)
  const hit = 0.55
  if (kind === 'storm') {
    t.fromTo(el, { x: fleetX(W), y: -40, autoAlpha: 0 }, { y: 6, autoAlpha: 1, duration: 0.4, ease: 'power2.out' }, 0)
    lightning(t, root, hit)
    lightning(t, root, hit + 0.6)
  } else {
    t.fromTo(el, { x: W + 60, y: 0, autoAlpha: 1 }, { x: fleetX(W) + 10, duration: hit, ease: 'power2.in' }, 0)
    t.fromTo(root.querySelector('.v-flash'), { opacity: 0.35 }, { opacity: 0, duration: 0.4 }, hit)
  }
  t.fromTo(root, { x: 0 }, { x: 6, duration: 0.06, repeat: 7, yoyo: true, ease: 'none', clearProps: 'transform' }, hit)
  boats.forEach(([b, hull], i) => {
    const at = hit + 0.05 + (i % 4) * 0.08
    t.to(hull, { rotation: i % 2 ? -105 : 105, svgOrigin: '0 0', duration: 0.8, ease: 'power1.in' }, at)
    t.to(b, { y: '+=62', duration: 1, ease: 'power2.in' }, at + 0.2)
    t.set(b, { autoAlpha: 0 }, at + 1.2)
  })
  t.to(el, { autoAlpha: 0, duration: 0.3 }, 1.9)
}
