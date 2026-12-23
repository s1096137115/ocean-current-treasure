import { useEffect, useRef } from 'react'
import { hazardName, me, others, type Card, type GameView, type HazardKind, type Player } from '../../core'
import { HazardIcon, Drop } from '../icons'

export function Avatar({ p, className = '' }: { p: Player; className?: string }) {
  return (
    <div className={`av ${className}`} style={{ background: p.color }}>
      {p.name.slice(0, 1)}
    </div>
  )
}

const showReveal = (s: GameView) => s.phase === 'reveal' || s.phase === 'settle'

function ChoiceBadge({ p }: { p: Player }) {
  if (!p.choice) return null
  return <span className={`badge flip ${p.choice}`}>{p.choice === 'go' ? '出' : '返'}</span>
}

export function Players({ s }: { s: GameView }) {
  const list = others(s)
  const wait = list.filter((p) => p.diving && !p.decided).length
  const hint =
    s.phase === 'decide'
      ? wait
        ? `${wait} 人還在想`
        : '全員已決定，準備揭曉'
      : s.phase === 'reveal'
        ? '同時揭曉！'
        : '頭像下方：海上的人顯示身上水滴，已回港顯示總數'
  return (
    <section data-zone="其他玩家" id="zPl">
      <div
        className={'pls' + (list.length > 4 ? ' many' : '')}
        style={{ gridTemplateColumns: `repeat(${Math.min(4, list.length)},minmax(0,1fr))` }}
      >
        {list.map((p) => {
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
            <div key={p.id} className={`pl ${st}`}>
              <Avatar p={p} />
              {badge}
              <span className="nm">{p.takenOver ? '電腦代打' : p.name}</span>
              <span className="cy num">
                <Drop />
                {p.diving ? p.carry : p.camp}
              </span>
            </div>
          )
        })}
      </div>
      <div className="plhint">{hint}</div>
    </section>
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

  const seen: Partial<Record<HazardKind, number>> = {}
  s.path.forEach((c) => {
    if (c.type === 'hazard') seen[c.hazard] = (seen[c.hazard] ?? 0) + 1
  })

  return (
    <section data-zone="探險路線" id="zPath">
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

export function MyStatus({ s }: { s: GameView }) {
  const m = me(s)
  const status = !m.diving ? '已回港' : s.phase === 'decide' ? (m.choice ? '已決定' : '思考中') : '海上'
  const st = m.diving ? (s.phase === 'decide' ? (m.choice ? 'done' : 'think') : '') : 'out'
  return (
    <section data-zone="我的狀態" id="zMe">
      <div className={`pl ${st}`}>
        <Avatar p={m} />
        {showReveal(s) && <ChoiceBadge p={m} />}
        <span className="nm">{status}</span>
      </div>
      <div className="stat risk">
        <small>身上（還沒保住）</small>
        <b className="num">
          <Drop />
          {m.carry}
        </b>
      </div>
      <div className="stat safe">
        <small>港口（安全）</small>
        <b className="num">
          <Drop />
          {m.camp}
        </b>
      </div>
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
