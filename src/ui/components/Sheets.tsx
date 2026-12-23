import { MAX_PLAYERS, MIN_PLAYERS, ranking, type GameState } from '../../core'
import { Avatar } from './GameScreen'

export function RoundEndSheet({ s, onNext }: { s: GameState; onNext: () => void }) {
  const end = s.roundEnd!
  return (
    <>
      <h2>{end.isLastRound ? '遊戲結束' : `第 ${s.round} 輪結束`}</h2>
      <p>{end.why}</p>
      {ranking(s).map((p, i) => {
        const gain = p.camp - p.roundStart
        return (
          <div className="rk" key={p.id}>
            <span className="num">{i + 1}</span>
            <Avatar p={p} />
            <span>{p.name}</span>
            <span className={'g' + (gain ? '' : ' z')}>{gain ? '+' + gain : '空手'}</span>
            <b className="num">{p.camp}</b>
          </div>
        )
      })}
      <button className="primary" onClick={onNext}>
        {end.isLastRound ? '再玩一局' : '下一輪'}
      </button>
    </>
  )
}

export const FRAMES: Record<string, [number, number] | null> = {
  auto: null,
  '360x640': [360, 640],
  '390x844': [390, 844],
  '430x932': [430, 932],
  '412x915': [412, 915],
}

export interface UiConfig {
  n: number
  frame: string
  zones: boolean
}

export function SettingsSheet({
  cfg,
  onChange,
  onClose,
}: {
  cfg: UiConfig
  onChange: (c: UiConfig) => void
  onClose: () => void
}) {
  const counts = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i)
  return (
    <>
      <h2>原型設定</h2>
      <p>改人數會重新開局。</p>
      <div className="lbl">玩家人數（含你）</div>
      <div className="row">
        {counts.map((n) => (
          <button key={n} className={'chip num' + (cfg.n === n ? ' on' : '')} onClick={() => onChange({ ...cfg, n })}>
            {n}
          </button>
        ))}
      </div>
      <div className="lbl">電腦上預覽的手機尺寸</div>
      <div className="row">
        {Object.keys(FRAMES).map((f) => (
          <button key={f} className={'chip' + (cfg.frame === f ? ' on' : '')} onClick={() => onChange({ ...cfg, frame: f })}>
            {f === 'auto' ? '填滿視窗' : f.replace('x', '×')}
          </button>
        ))}
      </div>
      <div className="note">在手機上開啟時一律填滿螢幕，這項只影響寬螢幕。</div>
      <div className="lbl" style={{ marginTop: 12 }}>
        顯示區塊高度
      </div>
      <div className="row">
        <button className={'chip' + (cfg.zones ? ' on' : '')} onClick={() => onChange({ ...cfg, zones: !cfg.zones })}>
          {cfg.zones ? '開啟' : '關閉'}
        </button>
      </div>
      <button className="primary" onClick={onClose}>
        完成
      </button>
    </>
  )
}
