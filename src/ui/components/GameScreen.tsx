import { useEffect, useRef } from 'react'
import {
  ME,
  hazardName,
  me,
  others,
  pathBottles,
  sum,
  type Card,
  type GameView,
  type HazardKind,
  type Player,
  type PlayerView,
} from '../../core'
import { BottleIcon, ChevronIcon, HazardIcon, Drop } from '../icons'
import { usePlayerRow } from '../usePlayerRow'
import { VoyageScene } from './VoyageScene'

export function Avatar({ p, className = '' }: { p: Player; className?: string }) {
  return (
    <div className={`av ${className}`} style={{ background: p.color }}>
      {p.name.slice(0, 1)}
    </div>
  )
}

/** 拿到的漂流瓶數量；沒有就不顯示 */
export function BottleCount({ p, className = '' }: { p: Player; className?: string }) {
  if (!p.bottles.length) return null
  return (
    <span className={`bottles num ${className}`} aria-label={`漂流瓶 ${p.bottles.length} 個`}>
      <BottleIcon />
      {p.bottles.length}
    </span>
  )
}

const showReveal = (s: GameView) => s.phase === 'reveal' || s.phase === 'settle'

function ChoiceBadge({ p }: { p: Player }) {
  if (!p.choice) return null
  return <span className={`badge flip ${p.choice}`}>{p.choice === 'go' ? '出' : '返'}</span>
}

/** 右欄一排放得下的其他玩家人數；超過才需要左右滑與展開 */
const ONE_ROW = 4

/** 左欄固定是自己，右欄才是其他人；只影響顯示，不動實際座位 */
export function Players({ s }: { s: GameView }) {
  const { ref, open, toggle } = usePlayerRow()
  const list = others(s)
  const fits = list.length <= ONE_ROW
  const wait = list.filter((p) => p.diving && !p.decided).length
  const hint =
    s.phase === 'decide'
      ? wait
        ? `${wait} 人還在想`
        : '全員已決定，準備揭曉'
      : s.phase === 'reveal'
        ? '同時揭曉！'
        : '海上顯示身上水滴，已回港顯示總數'
  return (
    <section data-zone="玩家" id="zPl">
      <div className={'mecol' + (open ? ' open' : '')}>
        <PlayerCell s={s} p={me(s)} mine />
      </div>
      <div className="rest">
        <div ref={ref} className={'pls ' + (fits ? 'fit' : open ? 'grid' : 'scroll')}>
          {list.map((p) => (
            <PlayerCell key={p.id} s={s} p={p} />
          ))}
        </div>
        {fits ? (
          <div className="plhint">{hint}</div>
        ) : (
          <button
            className={'plhint' + (open ? ' open' : '')}
            aria-expanded={open}
            aria-label={`${hint}，${open ? '收合玩家清單' : '展開所有玩家'}`}
            onClick={toggle}
          >
            {hint}
            <ChevronIcon />
          </button>
        )}
      </div>
    </section>
  )
}

function PlayerCell({ s, p, mine = false }: { s: GameView; p: PlayerView; mine?: boolean }) {
  let st = ''
  let badge: React.ReactNode = null
  if (!p.diving) {
    st = 'out'
    badge = <span className="badge camp">港</span>
  } else if (s.phase === 'decide') {
    st = p.decided ? 'done' : 'think'
    if (p.decided) badge = <span className="badge ok">✓</span>
  } else if (showReveal(s)) {
    badge = <ChoiceBadge p={p} />
  }
  return (
    <div className={`pl ${st}${mine ? ' me' : ''}`}>
      <div className="avw">
        <Avatar p={p} />
        <BottleCount p={p} className="corner" />
      </div>
      {badge}
      {mine ? (
        <>
          <span className="nm">
            <i>我</i>
            {/* 單機時名字就叫「我」，不重複顯示 */}
            {p.name !== ME.name && ` ${p.name}`}
          </span>
          <div className="mine">
            <small>身上</small>
            <b className="num risk">{p.carry}</b>
            <small>港口</small>
            <b className="num safe">{p.camp}</b>
          </div>
        </>
      ) : (
        <>
          <span className="nm">{p.takenOver ? '電腦代打' : p.name}</span>
          <span className="cy num">
            <Drop />
            {p.diving ? p.carry : p.camp}
          </span>
        </>
      )}
    </div>
  )
}

function CardView({ c, isNew }: { c: Card; isNew: boolean }) {
  if (c.type === 'treasure') {
    return (
      <div className={'card' + (isNew ? ' new' : '')}>
        <span className="v num">{c.value}</span>
        <Drop />
      </div>
    )
  }
  if (c.type === 'bottle') {
    return (
      <div className={'card bottle' + (isNew ? ' new' : '') + (c.takenBy === undefined ? '' : ' taken')}>
        <span className="v num">{c.value}</span>
        <BottleIcon />
        <span className="hn">{c.takenBy === undefined ? '漂流瓶' : '已拿走'}</span>
      </div>
    )
  }
  return (
    <div className={'card hz' + (isNew ? ' new' : '') + (c.bust ? ' bust' : '')}>
      <HazardIcon kind={c.hazard} />
      <span className="hn">{hazardName(c.hazard)}</span>
    </div>
  )
}

export function Path({ s }: { s: GameView }) {
  const pathRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = pathRef.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [s.path.length])

  const bottles = pathBottles(s)
  const seen: Partial<Record<HazardKind, number>> = {}
  s.path.forEach((c) => {
    if (c.type === 'hazard') seen[c.hazard] = (seen[c.hazard] ?? 0) + 1
  })

  return (
    <section data-zone="航線" id="zPath">
      <VoyageScene s={s} />
      <div className="path" ref={pathRef}>
        {s.path.length ? (
          // 卡片只會往後加，用 index 當 key 即可；最後一張掛 new 讓它掛載時播一次動畫
          s.path.map((c, i) => <CardView key={i} c={c} isNew={i === s.path.length - 1} />)
        ) : (
          <div className="card empty" />
        )}
      </div>
      <div className="info">
        <div className="pool">
          路上剩餘 <Drop />
          <b className="num">{s.pool}</b>
          {bottles.length > 0 && (
            <span className="onpath">
              漂流瓶 ×{bottles.length}（{sum(bottles)}）
            </span>
          )}
        </div>
        <div className="hzs">
          {(Object.keys(seen) as HazardKind[]).map((k) => (
            <span key={k} className={seen[k]! > 1 ? 'x2' : ''}>
              {hazardName(k)} ×{seen[k]}
            </span>
          ))}
        </div>
      </div>
      <div className={'msg' + (s.phase === 'bust' ? ' hot' : '')}>{s.msg}</div>
    </section>
  )
}

export function Actions({ s, onChoose }: { s: GameView; onChoose: (c: 'go' | 'back') => void }) {
  const m = me(s)
  if (!m.diving) {
    return (
      <section data-zone="按鈕區" id="zAct">
        <div className="timer">
          <span>觀戰中</span>
        </div>
        <div className="watch">你已安全回港，等其他人結束這一輪</div>
      </section>
    )
  }
  const on = s.phase === 'decide'
  const total = s.config.decideSeconds
  return (
    <section data-zone="按鈕區" id="zAct">
      <div className="timer">
        <span>
          {on ? (
            <>
              剩 <b className="num">{s.left}</b> 秒 · 逾時自動返航
            </>
          ) : (
            '等待翻牌…'
          )}
        </span>
        <div className={'bar' + (on && s.left <= 3 ? ' low' : '')}>
          <i style={{ width: `${on ? (s.left / total) * 100 : 0}%` }} />
        </div>
      </div>
      <div className={'btns' + (m.choice && on ? ' picked' : '')}>
        <button className={'bt go' + (m.choice === 'go' ? ' sel' : '')} disabled={!on} onClick={() => onChoose('go')}>
          繼續出航<small>{on && m.choice ? '揭曉前可改' : '冒險多拿'}</small>
        </button>
        <button
          className={'bt back' + (m.choice === 'back' ? ' sel' : '')}
          disabled={!on}
          onClick={() => onChoose('back')}
        >
          返航回港<small>{on && m.choice ? '揭曉前可改' : '保住水滴'}</small>
        </button>
      </div>
    </section>
  )
}
