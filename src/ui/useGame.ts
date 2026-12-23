// 單機模式：把 GameEngine 接到 React。類比 Android：engine 像 usecase，這個 hook 像 ViewModel。

import { useCallback, useEffect, useRef, useState } from 'react'
import { ME, fillSeats, toView, type Choice, type GameView } from '../core'
import { GameEngine } from '../flow/engine'

const MY_ID = 0

export function useGame(playerCount: number) {
  const [view, setView] = useState<GameView | null>(null)
  const engine = useRef<GameEngine | null>(null)

  const newGame = useCallback(() => {
    engine.current?.dispose()
    engine.current = new GameEngine(fillSeats([ME.name], playerCount), (s) => setView(toView(s, MY_ID)))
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
