// 玩家列的兩個互動：電腦滑鼠左右滑、收合與展開之間的過場。

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const MOVE: KeyframeAnimationOptions = { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }

/** 畫面座標換回元素自己的 px（寬螢幕預覽手機尺寸時，整個畫面有縮放） */
const scaleOf = (el: HTMLElement) => el.getBoundingClientRect().width / el.offsetWidth || 1

interface Snapshot {
  height: number
  cells: Array<{ x: number; y: number }>
}

function snapshot(el: HTMLElement): Snapshot {
  const k = scaleOf(el)
  const box = el.getBoundingClientRect()
  return {
    height: box.height / k,
    cells: [...el.children].map((c) => {
      const r = c.getBoundingClientRect()
      return { x: (r.left - box.left) / k, y: (r.top - box.top) / k }
    }),
  }
}

export function usePlayerRow() {
  const ref = useRef<HTMLDivElement>(null)
  const before = useRef<Snapshot | null>(null)
  const running = useRef<Animation[]>([])
  const [open, setOpen] = useState(false)

  // 觸控由瀏覽器原生處理；滑鼠預設不能拖曳捲動，直向滾輪也不會帶動橫向清單，所以自己補
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let drag: { x: number; left: number; k: number } | null = null
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || el.scrollWidth <= el.clientWidth) return
      e.preventDefault() // 避免拖曳時選到文字
      drag = { x: e.clientX, left: el.scrollLeft, k: scaleOf(el) }
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (drag) el.scrollLeft = drag.left - (e.clientX - drag.x) / drag.k
    }
    const end = () => {
      drag = null
    }
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) el.scrollLeft += e.deltaY
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
    el.addEventListener('wheel', wheel, { passive: true })
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', end)
      el.removeEventListener('pointercancel', end)
      el.removeEventListener('wheel', wheel)
    }
  }, [])

  const toggle = () => {
    if (ref.current) before.current = snapshot(ref.current)
    setOpen((o) => !o)
  }

  // 版面換好後，讓每個人從原本的位置移到新位置（類比 Compose 的 animateItemPlacement）
  useLayoutEffect(() => {
    const el = ref.current
    const from = before.current
    before.current = null
    if (!el || !from) return
    running.current.forEach((a) => a.cancel())
    running.current = []
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const to = snapshot(el)
    running.current = [el.animate([{ height: `${from.height}px` }, { height: `${to.height}px` }], MOVE)]
    ;[...el.children].forEach((c, i) => {
      const a = from.cells[i]
      const b = to.cells[i]
      if (!a || !b) return
      running.current.push(
        c.animate([{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px)` }, { transform: 'none' }], MOVE),
      )
    })
  }, [open])

  return { ref, open, toggle }
}
