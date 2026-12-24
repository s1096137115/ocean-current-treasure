// 純資料型別：不依賴 DOM、React 或網路，之後 server 端也能共用。

export type HazardKind = 'storm' | 'reef' | 'whirl' | 'pirate' | 'iceberg'

export type Card =
  | { type: 'treasure'; value: number }
  | { type: 'hazard'; hazard: HazardKind; bust?: boolean }
  /** 漂流瓶：不能平分，獨自返航的人才拿得到。被拿走後卡片仍留在 path，只記下 takenBy */
  | { type: 'bottle'; value: number; takenBy?: number }

export type Choice = 'go' | 'back'

/** 開局時的座位；index 就是 Player.id */
export interface Seat {
  name: string
  color: string
  bot: boolean
}

export interface Player {
  id: number
  name: string
  color: string
  /** 由電腦操作（補位，或真人斷線後接手） */
  bot: boolean
  /** 原本是真人，斷線後改由電腦接手 */
  takenOver: boolean
  /** 港口（安全）的水滴，已含拿到的漂流瓶 */
  camp: number
  /** 拿到的漂流瓶面額；分數已加進 camp，這裡只供顯示 */
  bottles: number[]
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
  /** 已洗入牌堆但還沒翻到的漂流瓶面額，會留到後面幾輪 */
  hiddenBottles: number[]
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

/** 給某一位玩家看的玩家資料：揭曉前，別人的 choice 一律是 null，只看得到 decided */
export interface PlayerView extends Player {
  decided: boolean
}

/** 給某一位玩家看的畫面狀態：不含牌堆內容，連線時只傳這個 */
export interface GameView {
  config: GameConfig
  myId: number
  round: number
  players: PlayerView[]
  path: Card[]
  deckLeft: number
  pool: number
  phase: Phase
  msg: string
  left: number
  roundEnd: RoundEnd | null
}

/** 亂數來源，注入以便測試與日後 server 端重播 */
export type Rng = () => number
