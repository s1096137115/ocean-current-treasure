// 連線模式：把 HostRoom／GuestRoom 接到 React。

import { useCallback, useEffect, useRef, useState } from 'react'
import { GuestRoom } from '../net/guest'
import { HostRoom } from '../net/host'
import type { Room, RoomState } from '../net/room'

export function useRoom() {
  const [state, setState] = useState<RoomState | null>(null)
  const room = useRef<Room | null>(null)

  const leave = useCallback(() => {
    room.current?.leave()
    room.current = null
    setState(null)
  }, [])

  const host = useCallback((name: string) => {
    room.current?.leave()
    room.current = new HostRoom(name, setState)
  }, [])

  const join = useCallback((code: string, name: string) => {
    room.current?.leave()
    room.current = new GuestRoom(code, name, setState)
  }, [])

  useEffect(() => () => room.current?.leave(), [])

  return { state, room, host, join, leave }
}
