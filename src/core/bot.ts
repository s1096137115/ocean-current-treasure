// 電腦玩家的判斷。只看得到真人也看得到的資訊：BotView 不含牌堆順序與別人本回合的選擇。

import { HAZARDS, HAZARD_COPIES, TREASURE_VALUES } from './constants'
import { pathBottles, sum } from './game'
import type { Choice, GameState, Player, Rng } from './types'

/** 桌面上公開的資訊；型別擋住 deck、hiddenBottles 與 choice，避免電腦偷看 */
export type BotView = Pick<GameState, 'config' | 'round' | 'path' | 'pool' | 'removed'> & {
  players: Omit<Player, 'choice'>[]
  /** 已洗入牌堆、還沒翻到的瓶數：由每輪固定洗入一個與翻開過的瓶數即可推得 */
  bottlesLeft: number
}

/**
 * 各項考量的權重，正值傾向返航、負值傾向繼續。
 * 由電腦自我對戰約兩百萬局調整而得，不是手動設定；改動規則或牌組後應重新調整。
 */
const W = {
  base: -3.2,
  /** 下一張就失敗的機率 */
  risk: 6,
  /** 身上水滴，以及它預期會損失的量 */
  carry: 0.11,
  carryAtRisk: 0.64,
  /** 路上剩餘的水滴 */
  pool: 0.34,
  poolAtRisk: 0.43,
  poolShare: 0.13,
  /** 路上的漂流瓶；海上人越少，越可能獨自拿到 */
  bottle: 0.18,
  bottleShare: 0.4,
  /** 繼續的話，下一張預期分到的水滴 */
  gain: -1.1,
  /** 海上人數的倒數 */
  fewLeft: -3.3,
  /** 領先最高分對手的分數（落後為負）除以剩餘輪數：領先時保守，落後時冒險 */
  lead: 0.21,
}

export function botChoice(s: BotView, me: Omit<Player, 'choice'>, rng: Rng): Choice {
  const bottles = sum(pathBottles(s))
  // 現在返航什麼都拿不到，繼續不會更差
  if (me.carry + s.pool + bottles === 0) return 'go'

  // 算牌：總張數扣掉已翻開與永久移除的，就是牌堆裡還有什麼
  const seenTreasure = sum(s.path.map((c) => (c.type === 'treasure' ? c.value : 0)))
  const treasureCards = TREASURE_VALUES.length - s.path.filter((c) => c.type === 'treasure').length
  let hazardCards = 0
  let deadlyCards = 0
  for (const { kind } of HAZARDS) {
    const seen = s.path.filter((c) => c.type === 'hazard' && c.hazard === kind).length
    const left = HAZARD_COPIES - (s.removed[kind] ?? 0) - seen
    hazardCards += left
    if (seen) deadlyCards += left
  }
  const deckLeft = treasureCards + hazardCards + s.bottlesLeft
  if (!deckLeft) return 'go' // 牌堆已空，留在海上也會安全回港

  const n = s.players.filter((p) => p.diving).length
  const risk = deadlyCards / deckLeft
  const gain = (sum(TREASURE_VALUES) - seenTreasure) / deckLeft / n
  const best = Math.max(...s.players.filter((p) => p.id !== me.id).map((p) => p.camp + p.carry))
  const lead = (me.camp + me.carry - best) / (s.config.rounds - s.round + 1)

  const score =
    W.base +
    W.risk * risk +
    (W.carry + W.carryAtRisk * risk) * me.carry +
    (W.pool + W.poolAtRisk * risk + W.poolShare / n) * s.pool +
    (W.bottle + W.bottleShare / n) * bottles +
    W.gain * gain +
    W.fewLeft / n +
    W.lead * lead
  // 保留隨機：每台電腦都算出同一答案的話會一起行動，反而好預測
  return rng() < 1 / (1 + Math.exp(-score)) ? 'back' : 'go'
}

/** 由完整狀態取出電腦可以看的部分 */
export function toBotView(s: GameState): BotView {
  const { config, round, path, pool, removed } = s
  return {
    config,
    round,
    path,
    pool,
    removed,
    players: s.players.map(({ choice: _, ...p }) => p),
    bottlesLeft: s.hiddenBottles.length,
  }
}
