// 單機模式：把 GameEngine 接到 React。類比 Android：engine 像 usecase，這個 hook 像 ViewModel。

import { useCallback, useEffect, useRef, useState } from 'react'
import { ME, fillSeats, toView, type Choice, type GameView } from '../core'
import { GameEngine } from '../flow/engine'

const MY_ID = 0

export function useGame(playerCount: number, decideSeconds: number) {
  const [view, setView] = useState<GameView | null>(null)
  const engine = useRef<GameEngine | null>(null)

  // 用 ref 讀最新秒數，改秒數才不會重新開局
  const seconds = useRef(decideSeconds)
  useEffect(() => {
    seconds.current = decideSeconds
    engine.current?.setDecideSeconds(decideSeconds)
  }, [decideSeconds])

  const newGame = useCallback(() => {
    engine.current?.dispose()
    engine.current = new GameEngine(fillSeats([ME.name], playerCount), (s) => setView(toView(s, MY_ID)), {
      decideSeconds: seconds.current,
    })
    engine.current.startRound()
  }, [playerCount])

  useEffect(() => {
    newGame()
    return () => engine.current?.dispose()
  }, [newGame])

  const choose = useCallback((c: Choice) => engine.current?.pick(MY_ID, c), [])

  const nextRound = useCallback(() => {
    if (engine.current?.state.roundEnd?.isLastRound) newGame()
    else engine.current?.startRound()
  }, [newGame])

  return { view, choose, nextRound }
}
