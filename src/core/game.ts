// 遊戲規則：全部是純函式（舊 state -> 新 state），不碰 DOM、不排計時器。
// 「什麼時候呼叫下一步」由呼叫端（ui/useGame 或日後的 server）決定。

import {
  BOTS,
  BOTTLE_VALUES,
  DEFAULT_DECIDE_SECONDS,
  DEFAULT_ROUNDS,
  HAZARDS,
  HAZARD_COPIES,
  ME,
  TREASURE_VALUES,
  hazardName,
} from './constants'
import type { Card, Choice, GameConfig, GameState, Player, Rng, Seat } from './types'

const clone = (s: GameState): GameState => structuredClone(s)

export const activePlayers = (s: GameState): Player[] => s.players.filter((p) => p.diving)

/** 還留在路上、沒被拿走的漂流瓶面額 */
export const pathBottles = (s: { path: Card[] }): number[] =>
  s.path.flatMap((c) => (c.type === 'bottle' && c.takenBy === undefined ? [c.value] : []))

export const sum = (ns: number[]): number => ns.reduce((a, b) => a + b, 0)

export function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 真人依序入座，不足 total 的座位由電腦補滿（顏色不重複，電腦撞名時加註） */
export function fillSeats(humanNames: string[], total: number): Seat[] {
  const palette = [ME, ...BOTS]
  return palette.slice(0, Math.max(total, humanNames.length)).map(({ name, color }, i) => {
    if (i < humanNames.length) return { name: humanNames[i], color, bot: false }
    return { name: humanNames.includes(name) ? `${name}（電腦）` : name, color, bot: true }
  })
}

export function createGame(seats: Seat[], opts: Partial<GameConfig> = {}): GameState {
  const config: GameConfig = {
    playerCount: seats.length,
    rounds: opts.rounds ?? DEFAULT_ROUNDS,
    decideSeconds: opts.decideSeconds ?? DEFAULT_DECIDE_SECONDS,
  }
  return {
    config,
    round: 0,
    removed: {},
    hiddenBottles: [],
    players: seats.map((p, id) => ({
      id,
      name: p.name,
      color: p.color,
      bot: p.bot,
      takenOver: false,
      camp: 0,
      bottles: [],
      carry: 0,
      diving: true,
      choice: null,
      roundStart: 0,
    })),
    path: [],
    deck: [],
    pool: 0,
    phase: 'idle',
    msg: '',
    left: config.decideSeconds,
    roundEnd: null,
  }
}

export function buildDeck(s: GameState, rng: Rng): Card[] {
  const treasures: Card[] = TREASURE_VALUES.map((value) => ({ type: 'treasure', value }))
  const hazards: Card[] = HAZARDS.flatMap(({ kind }) =>
    Array.from({ length: HAZARD_COPIES - (s.removed[kind] ?? 0) }, () => ({ type: 'hazard' as const, hazard: kind })),
  )
  const bottles: Card[] = s.hiddenBottles.map((value) => ({ type: 'bottle', value }))
  return shuffle([...treasures, ...hazards, ...bottles], rng)
}

export function startRound(prev: GameState, rng: Rng): GameState {
  const s = clone(prev)
  s.round++
  s.path = []
  s.pool = 0
  s.roundEnd = null
  s.players.forEach((p) => {
    p.carry = 0
    p.diving = true
    p.choice = null
    p.roundStart = p.camp
  })
  const bottle = BOTTLE_VALUES[s.round - 1]
  if (bottle !== undefined) s.hiddenBottles.push(bottle)
  s.deck = buildDeck(s, rng)
  s.phase = 'flip'
  s.msg = `第 ${s.round} 輪開始，全員出航`
  return s
}

/** 翻一張牌。牌堆空了會直接結束本輪。 */
export function drawCard(prev: GameState): GameState {
  if (!prev.deck.length) return endRound(prev, '卡牌翻完了，留在海上的人帶著水滴回港')
  const s = clone(prev)
  const card = s.deck.pop()!
  s.path.push(card)
  s.phase = 'flip'
  const a = activePlayers(s)

  if (card.type === 'treasure') {
    const share = Math.floor(card.value / a.length)
    const rest = card.value % a.length
    a.forEach((p) => (p.carry += share))
    s.pool += rest
    s.msg = share
      ? `發現 ${card.value} 顆水滴，海上 ${a.length} 人各分 ${share} 顆` + (rest ? `，剩 ${rest} 顆留在路上` : '')
      : `發現 ${card.value} 顆水滴，不夠分，全部留在路上`
    return s
  }

  if (card.type === 'bottle') {
    // 翻開後就不再回牌堆：這輪沒人拿走，path 清空時即永久移除
    s.hiddenBottles = s.hiddenBottles.filter((v) => v !== card.value)
    s.msg = `發現漂流瓶（${card.value} 分），獨自返航的人才能拿走`
    return s
  }

  const same = s.path.filter((c) => c.type === 'hazard' && c.hazard === card.hazard).length
  if (same >= 2) {
    card.bust = true
    s.removed[card.hazard] = (s.removed[card.hazard] ?? 0) + 1
    a.forEach((p) => (p.carry = 0))
    s.phase = 'bust'
    s.msg = `第二次遇到${hazardName(card.hazard)}！海上的人丟掉身上所有水滴${pathBottles(s).length ? '，漂流瓶也漂走了' : ''}`
    return s
  }
  s.msg = `遇到${hazardName(card.hazard)}，再出現一次就會失敗`
  return s
}

export const bustCard = (s: GameState): (Card & { type: 'hazard' }) | undefined =>
  s.path.find((c): c is Card & { type: 'hazard' } => c.type === 'hazard' && !!c.bust)

export function beginDecision(prev: GameState): GameState {
  const s = clone(prev)
  s.phase = 'decide'
  s.left = s.config.decideSeconds
  s.players.forEach((p) => (p.choice = null))
  s.msg = '要繼續出航，還是返航回港？'
  return s
}

/** 電腦玩家的簡易 AI：身上越多、危險越多、路上越多，越想返航 */
export function botChoice(s: GameState, p: Player, rng: Rng): Choice {
  const hazardCount = s.path.filter((c) => c.type === 'hazard').length
  const pr = Math.min(0.9, 0.06 + p.carry * 0.025 + hazardCount * 0.13 + s.pool * 0.02)
  return rng() < pr ? 'back' : 'go'
}

export function pick(prev: GameState, playerId: number, choice: Choice): GameState {
  if (prev.phase !== 'decide') return prev
  const p0 = prev.players[playerId]
  if (!p0?.diving) return prev
  const s = clone(prev)
  s.players[playerId].choice = choice
  return s
}

export const everyoneDecided = (s: GameState): boolean => activePlayers(s).every((p) => p.choice)

/** 真人斷線：座位改由電腦操作，水滴與已做的選擇都保留 */
export function takeOver(prev: GameState, playerId: number): GameState {
  if (!prev.players[playerId] || prev.players[playerId].bot) return prev
  const s = clone(prev)
  s.players[playerId].bot = true
  s.players[playerId].takenOver = true
  return s
}

/** 倒數一秒；歸零時：電腦補選、真人沒選就自動返航 */
export function tick(prev: GameState, rng: Rng): GameState {
  if (prev.phase !== 'decide') return prev
  const s = clone(prev)
  s.left--
  if (s.left <= 0) {
    s.players.forEach((p) => {
      if (p.diving && !p.choice) p.choice = p.bot ? botChoice(s, p, rng) : 'back'
    })
  }
  return s
}

export function reveal(prev: GameState): GameState {
  if (prev.phase !== 'decide') return prev
  const s = clone(prev)
  s.phase = 'reveal'
  const back = activePlayers(s).filter((p) => p.choice === 'back')
  s.msg = back.length ? `${back.length} 人返航：${back.map((p) => p.name).join('、')}` : '全員繼續出航！'
  return s
}

/** 返航者帶回身上水滴，並平分路上剩餘；只有一人返航時，另外獨得路上所有漂流瓶 */
export function settle(prev: GameState): GameState {
  const s = clone(prev)
  const back = activePlayers(s).filter((p) => p.choice === 'back')
  if (back.length) {
    const share = Math.floor(s.pool / back.length)
    s.pool -= share * back.length
    back.forEach((p) => {
      p.camp += p.carry + share
      p.carry = 0
      p.diving = false
    })
    s.msg = share
      ? `返航者帶回身上水滴，並平分路上 ${share * back.length} 顆（每人 ${share}）`
      : '返航者帶回身上水滴（路上不夠分）'
    const bottles = pathBottles(s)
    if (bottles.length && back.length === 1) {
      const [p] = back
      p.bottles.push(...bottles)
      p.camp += sum(bottles)
      s.path.forEach((c) => {
        if (c.type === 'bottle') c.takenBy ??= p.id
      })
      s.msg = `${p.name}獨自返航，拿到漂流瓶 +${sum(bottles)}`
    } else if (bottles.length) {
      s.msg += '；多人同時返航，漂流瓶沒人拿'
    }
  }
  s.phase = 'settle'
  return s
}

export function endRound(prev: GameState, why: string): GameState {
  const s = clone(prev)
  const busted = s.path.some((c) => c.type === 'hazard' && c.bust)
  if (!busted) {
    activePlayers(s).forEach((p) => {
      p.camp += p.carry
      p.carry = 0
    })
  }
  s.phase = 'end'
  s.roundEnd = { why, isLastRound: s.round >= s.config.rounds }
  return s
}

/** 名次；同分並列 */
export const rankOf = (s: { players: Player[] }, p: Player): number =>
  1 + s.players.filter((x) => x.camp > p.camp).length

/** 本輪排名（港口水滴由多到少） */
export const ranking = <P extends Player>(s: { players: P[] }): P[] => [...s.players].sort((a, b) => b.camp - a.camp)
