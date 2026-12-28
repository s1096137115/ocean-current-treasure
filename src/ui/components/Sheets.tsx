import { MAX_PLAYERS, MIN_PLAYERS, rankOf, ranking, type GameView } from '../../core'
import { buildTimeLabel, versionLabel } from '../../version'
import { DecideSecondsPicker } from './DecideSecondsPicker'
import { Avatar, BottleCount } from './GameScreen'

export function RoundEndSheet({
  s,
  onNext,
  lastLabel = '再玩一局',
}: {
  s: GameView
  /** 沒給代表不是由我決定（連線時的加入者），改顯示等待文字 */
  onNext?: () => void
  lastLabel?: string
}) {
  const end = s.roundEnd!
  return (
    <>
      <h2>{end.isLastRound ? '遊戲結束' : `第 ${s.round} 輪結束`}</h2>
      <p>{end.why}</p>
      {ranking(s).map((p) => {
        const gain = p.camp - p.roundStart
        return (
          <div className="rk" key={p.id}>
            <span className="num">{rankOf(s, p)}</span>
            <Avatar p={p} />
            <span className="who">
              {p.name}
              <BottleCount p={p} />
            </span>
            <span className={'g' + (gain ? '' : ' z')}>{gain ? '+' + gain : '空手'}</span>
            <b className="num">{p.camp}</b>
          </div>
        )
      })}
      {onNext ? (
        <button className="primary" onClick={onNext}>
          {end.isLastRound ? lastLabel : '下一輪'}
        </button>
      ) : (
        <p className="waiting">{end.isLastRound ? '等房主回到等候室…' : '等房主開始下一輪…'}</p>
      )}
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
  /** 單機的每回合選擇時間；連線時由房主在等候室決定 */
  decideSeconds: number
  frame: string
  zones: boolean
}

export function SettingsSheet({
  cfg,
  onChange,
  onClose,
  solo,
  onLeave,
}: {
  cfg: UiConfig
  onChange: (c: UiConfig) => void
  onClose: () => void
  /** 只有單機對局中才能在這裡改人數與選擇時間 */
  solo: boolean
  onLeave?: { label: string; run: () => void }
}) {
  const counts = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i)
  return (
    <>
      <h2>設定</h2>
      {solo && (
        <>
          <p>改人數會重新開局。</p>
          <div className="lbl">玩家人數（含你）</div>
          <div className="row">
            {counts.map((n) => (
              <button key={n} className={'chip num' + (cfg.n === n ? ' on' : '')} onClick={() => onChange({ ...cfg, n })}>
                {n}
              </button>
            ))}
          </div>
          <DecideSecondsPicker value={cfg.decideSeconds} onChange={(decideSeconds) => onChange({ ...cfg, decideSeconds })} />
          <div className="note" style={{ margin: '-6px 0 14px' }}>
            改時間不會重新開局，從下一次選擇開始生效。
          </div>
        </>
      )}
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
      <div className="ver">
        版本 {versionLabel}・{buildTimeLabel} 建置
      </div>
      <button className="primary" onClick={onClose}>
        完成
      </button>
      {onLeave && (
        <button className="secondary" onClick={onLeave.run}>
          {onLeave.label}
        </button>
      )}
    </>
  )
}
