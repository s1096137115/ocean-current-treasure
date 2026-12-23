// 把 core 的純函式串成「會自己動」的遊戲流程：計時器、電腦玩家思考時間都在這裡。
// 類比 Android：core 像 domain/usecase，這個 hook 像 ViewModel。

import { useCallback, useEffect, useRef, useState } from 'react'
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
  me,
  pick,
  reveal,
  settle,
  startRound,
  tick,
  type Choice,
  type GameState,
} from '../core'

const rng = Math.random

export function useGame(playerCount: number) {
  const [state, setState] = useState<GameState>(() => createGame(playerCount))
  const ref = useRef(state)
  const timers = useRef<number[]>([])

  const commit = (s: GameState) => {
    ref.current = s
    setState(s)
  }
  const later = (f: () => void, ms: number) => {
    timers.current.push(window.setTimeout(f, ms))
  }
  const clearTimers = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }

  const flow = useRef({
    startRound() {
      commit(startRound(ref.current, rng))
      later(flow.draw, 900)
    },
    draw() {
      const s = drawCard(ref.current)
      commit(s)
      if (s.phase === 'end') return
      if (s.phase === 'bust') {
        const name = hazardName(bustCard(s)!.hazard)
        later(() => commit(endRound(ref.current, `${name}出現兩次，探險失敗`)), 2200)
        return
      }
      later(flow.decide, 1000)
    },
    decide() {
      const s = beginDecision(ref.current)
      commit(s)
      const fast = !me(s).diving
      s.players.forEach((p) => {
        if (p.isMe || !p.diving) return
        const t = fast ? 300 + rng() * 900 : 800 + rng() * 4200
        later(() => flow.pick(p.id, botChoice(ref.current, ref.current.players[p.id], rng)), t)
      })
      later(flow.tick, 1000)
    },
    tick() {
      if (ref.current.phase !== 'decide') return
      const s = tick(ref.current, rng)
      commit(s)
      if (s.left <= 0) flow.reveal()
      else later(flow.tick, 1000)
    },
    pick(id: number, c: Choice) {
      if (ref.current.phase !== 'decide') return
      const s = pick(ref.current, id, c)
      commit(s)
      if (everyoneDecided(s)) later(flow.reveal, 500)
    },
    reveal() {
      if (ref.current.phase !== 'decide') return
      commit(reveal(ref.current))
      later(() => {
        commit(settle(ref.current))
        later(() => {
          if (!activePlayers(ref.current).length) commit(endRound(ref.current, '所有人都回港了'))
          else flow.draw()
        }, 1400)
      }, 1500)
    },
  }).current

  const newGame = useCallback((n: number) => {
    clearTimers()
    commit(createGame(n))
    flow.startRound()
  }, [])

  useEffect(() => {
    newGame(playerCount)
    return clearTimers
  }, [playerCount, newGame])

  const choose = useCallback((c: Choice) => flow.pick(0, c), [flow])

  const nextRound = useCallback(() => {
    if (ref.current.roundEnd?.isLastRound) newGame(ref.current.config.playerCount)
    else flow.startRound()
  }, [flow, newGame])

  return { state, choose, nextRound }
}
