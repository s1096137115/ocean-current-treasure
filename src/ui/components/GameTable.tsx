import type { Choice, GameView } from '../../core'
import { GearIcon } from '../icons'
import { Actions, MyStatus, Path, Players } from './GameScreen'

/** 對局畫面，單機與連線共用；資料只來自 GameView */
export function GameTable({
  s,
  onChoose,
  onSettings,
}: {
  s: GameView
  onChoose: (c: Choice) => void
  onSettings: () => void
}) {
  return (
    <>
      <header data-zone="回合列" id="zTop">
        <div className="t">
          第 <span className="num">{s.round}</span> 輪／共 {s.config.rounds} 輪
          <small>
            第 <span className="num">{s.path.length}</span> 張卡 · 牌堆 <span className="num">{s.deckLeft}</span>
          </small>
        </div>
        <button className="gear" aria-label="設定" onClick={onSettings}>
          <GearIcon />
        </button>
      </header>
      <Players s={s} />
      <Path s={s} />
      <MyStatus s={s} />
      <Actions s={s} onChoose={onChoose} />
    </>
  )
}
