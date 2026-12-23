// 完整狀態 -> 某位玩家看得到的狀態。
// 連線時只有這裡的輸出會離開房主的瀏覽器，所以「不能讓別人知道的事」都在這裡擋掉。

import type { GameState, GameView, PlayerView } from './types'

export function toView(s: GameState, myId: number): GameView {
  const secret = s.phase === 'decide'
  const spectating = secret && !s.players[myId].diving
  return {
    config: s.config,
    myId,
    round: s.round,
    players: s.players.map((p) => ({
      ...p,
      decided: p.choice !== null,
      choice: secret && p.id !== myId ? null : p.choice,
    })),
    path: s.path,
    deckLeft: s.deck.length,
    pool: s.pool,
    phase: s.phase,
    msg: spectating ? '你已回港，正在觀戰' : s.msg,
    left: s.left,
    roundEnd: s.roundEnd,
  }
}

export const me = (v: GameView): PlayerView => v.players[v.myId]

/** 其他玩家，從我的下一個座位開始排 */
export const others = (v: GameView): PlayerView[] => [...v.players.slice(v.myId + 1), ...v.players.slice(0, v.myId)]
