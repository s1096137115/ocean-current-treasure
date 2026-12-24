// 房主與加入者共用的型別、房號與 PeerJS 錯誤轉換。

import type { Choice, GameView } from '../core'
import type { LobbyInfo } from './protocol'

export type RoomStatus = 'connecting' | 'lobby' | 'playing' | 'closed'

export interface RoomState {
  role: 'host' | 'guest'
  status: RoomStatus
  code: string
  lobby: LobbyInfo | null
  view: GameView | null
  /** 給玩家看的說明；status 為 closed 時是關閉原因 */
  notice: string
}

/** 畫面只透過這個介面操作房間，不必分辨自己是房主還是加入者 */
export interface Room {
  choose(c: Choice): void
  leave(): void
  /** 以下只有房主有作用 */
  setTotal(n: number): void
  setDecideSeconds(n: number): void
  start(): void
  next(): void
}

/** 配對伺服器是公用的，加前綴避免和別人的 app 撞號 */
const PREFIX = 'ocean-current-treasure-'
/** 去掉容易看錯的 0 O 1 I L */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
export const CODE_LENGTH = 5

export const peerIdOf = (code: string): string => PREFIX + code

export const newCode = (): string =>
  Array.from(crypto.getRandomValues(new Uint32Array(CODE_LENGTH)), (n) => ALPHABET[n % ALPHABET.length]).join('')

export const cleanCode = (s: string): string =>
  [...s.toUpperCase()]
    .filter((c) => ALPHABET.includes(c))
    .slice(0, CODE_LENGTH)
    .join('')

export const PING_MS = 2000
/** 這麼久沒收到對方消息就當作斷線 */
export const SILENT_MS = 12000

/**
 * 固定間隔檢查對方是否還在。手機鎖屏或分頁被凍結時計時器會停住，
 * 醒來後第一次檢查不能拿睡著的時間怪對方，所以間隔異常時重新起算。
 */
export function watchSilence(check: (now: number) => void, resetAll: (now: number) => void): () => void {
  let last = Date.now()
  const t = setInterval(() => {
    const now = Date.now()
    if (now - last > PING_MS * 2.5) resetAll(now)
    last = now
    check(now)
  }, PING_MS)
  return () => clearInterval(t)
}

export function peerErrorText(type: string): string {
  switch (type) {
    case 'peer-unavailable':
      return '找不到這個房間，請確認房號，或請房主重新建房'
    case 'browser-incompatible':
      return '這個瀏覽器不支援連線對戰，請換 Chrome 或 Safari'
    default:
      return '連不上配對伺服器，請檢查網路後再試一次'
  }
}
