// 讓遊戲「自己動」：計時、翻牌節奏、電腦玩家的思考時間。
// 不依賴 React 與網路；單機由 ui/useGame 使用，連線時由房主（net/host）使用。

import {
  activePlayers,
  beginDecision,
  botChoice,
  bustCard,
  createGame,
  drawCard,
  endRound,
  everyoneDecided,
  hazardName,
  pick,
  reveal,
  settle,
  startRound,
  takeOver,
  tick,
  toBotView,
  type Choice,
  type GameConfig,
  type GameState,
  type Rng,
  type Seat,
} from '../core'

/** 每輪開始到翻第一張牌：要等海面上的船出航就位（ui/useVoyage），再留一點空檔 */
const DEPART_MS = 2800

export class GameEngine {
  state: GameState
  private timers = new Set<ReturnType<typeof setTimeout>>()
  private onChange: (s: GameState) => void
  private rng: Rng
  private nextDecideSeconds: number

  constructor(
    seats: Seat[],
    onChange: (s: GameState) => void,
    opts: Partial<GameConfig> = {},
    rng: Rng = Math.random,
  ) {
    this.state = createGame(seats, opts)
    this.nextDecideSeconds = this.state.config.decideSeconds
    this.onChange = onChange
    this.rng = rng
  }

  startRound() {
    if (this.state.phase !== 'idle' && this.state.phase !== 'end') return
    if (this.state.roundEnd?.isLastRound) return
    this.commit(startRound(this.state, this.rng))
    this.later(() => this.draw(), DEPART_MS)
  }

  pick(id: number, c: Choice) {
    if (this.state.phase !== 'decide') return
    this.commit(pick(this.state, id, c))
    if (everyoneDecided(this.state)) this.later(() => this.reveal(), 500)
  }

  /** 對局中改選擇時間；進行中的倒數不變，下一次選擇才套用 */
  setDecideSeconds(n: number) {
    this.nextDecideSeconds = n
  }

  /** 真人斷線，座位改由電腦接手；若正在決策且還沒選，電腦馬上開始想 */
  takeOver(id: number) {
    this.commit(takeOver(this.state, id))
    const p = this.state.players[id]
    if (this.state.phase === 'decide' && p.diving && !p.choice) this.botThink(id, 300 + this.rng() * 900)
  }

  dispose() {
    this.timers.forEach(clearTimeout)
    this.timers.clear()
  }

  private commit(s: GameState) {
    this.state = s
    this.onChange(s)
  }

  private later(f: () => void, ms: number) {
    const t = setTimeout(() => {
      this.timers.delete(t)
      f()
    }, ms)
    this.timers.add(t)
  }

  private draw() {
    this.commit(drawCard(this.state))
    if (this.state.phase === 'end') return
    if (this.state.phase === 'bust') {
      const name = hazardName(bustCard(this.state)!.hazard)
      this.later(() => this.commit(endRound(this.state, `${name}出現兩次，航行失敗`)), 2200)
      return
    }
    this.later(() => this.decide(), 1000)
  }

  private decide() {
    const config = { ...this.state.config, decideSeconds: this.nextDecideSeconds }
    this.commit(beginDecision({ ...this.state, config }))
    const active = activePlayers(this.state)
    const fast = active.every((p) => p.bot) // 沒有真人在海上就不用等太久
    active.forEach((p) => {
      if (p.bot) this.botThink(p.id, fast ? 300 + this.rng() * 900 : 800 + this.rng() * 4200)
    })
    this.later(() => this.tick(), 1000)
  }

  private botThink(id: number, ms: number) {
    this.later(() => this.pick(id, botChoice(toBotView(this.state), this.state.players[id], this.rng)), ms)
  }

  private tick() {
    if (this.state.phase !== 'decide') return
    this.commit(tick(this.state, this.rng))
    if (this.state.left <= 0) this.reveal()
    else this.later(() => this.tick(), 1000)
  }

  private reveal() {
    if (this.state.phase !== 'decide') return
    this.commit(reveal(this.state))
    this.later(() => {
      this.commit(settle(this.state))
      this.later(() => {
        if (!activePlayers(this.state).length) this.commit(endRound(this.state, '所有人都回港了'))
        else this.draw()
      }, 1400)
    }, 1500)
  }
}
