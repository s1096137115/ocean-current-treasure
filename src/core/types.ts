// 純資料型別：不依賴 DOM、React 或網路，之後 server 端也能共用。

export type HazardKind = 'jelly' | 'shark' | 'swirl' | 'air' | 'wreck'

export type Card =
  | { type: 'treasure'; value: number }
  | { type: 'hazard'; hazard: HazardKind; bust?: boolean }

export type Choice = 'go' | 'back'

export interface Player {
  id: number
  name: string
  color: string
  isMe: boolean
  /** 港口（安全）的水滴 */
  camp: number
  /** 身上（還沒保住）的水滴 */
  carry: number
  /** 是否還在海上 */
  diving: boolean
  choice: Choice | null
  /** 本輪開始時的 camp，用來算本輪收穫 */
  roundStart: number
}

/**
 * idle   尚未開始
 * flip   翻牌中
 * bust   同種危險出現第二次
 * decide 秘密選擇中
 * reveal 同時揭曉
 * settle 返航者結算
 * end    本輪結束
 */
export type Phase = 'idle' | 'flip' | 'bust' | 'decide' | 'reveal' | 'settle' | 'end'

export interface GameConfig {
  playerCount: number
  rounds: number
  decideSeconds: number
}

export interface RoundEnd {
  why: string
  isLastRound: boolean
}

export interface GameState {
  config: GameConfig
  round: number
  /** 因爆掉而永久移出牌庫的危險卡張數 */
  removed: Partial<Record<HazardKind, number>>
  players: Player[]
  path: Card[]
  deck: Card[]
  /** 路上剩餘（分不完留下）的水滴 */
  pool: number
  phase: Phase
  msg: string
  /** 決策剩餘秒數 */
  left: number
  roundEnd: RoundEnd | null
}

/** 亂數來源，注入以便測試與日後 server 端重播 */
export type Rng = () => number
