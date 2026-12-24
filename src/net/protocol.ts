// 房主與加入者之間的訊息格式。對方送來的東西一律當成未知資料，先檢查再使用。

import type { Choice, GameView } from '../core'

/** 訊息格式不相容時加一，避免新舊版網頁連在一起 */
export const PROTOCOL = 2
export const NAME_MAX = 6

export interface LobbyInfo {
  /** 依座位順序；第一位是房主 */
  names: string[]
  myIndex: number
  /** 含電腦玩家的總人數 */
  total: number
  /** 每回合決策倒數秒數；房主還是舊版網頁時不會有 */
  decideSeconds?: number
}

export type RejectReason = 'full' | 'started' | 'version'

/** 加入者 -> 房主。pick 帶輪數與第幾張卡，遲到的選擇才不會算到下一次決策 */
export type GuestMsg =
  | { t: 'join'; v: number; name: string }
  | { t: 'pick'; round: number; turn: number; choice: Choice }
  | { t: 'pong' }
  | { t: 'leave' }

/** 房主 -> 加入者 */
export type HostMsg =
  | { t: 'lobby'; lobby: LobbyInfo }
  | { t: 'view'; view: GameView }
  | { t: 'rejected'; reason: RejectReason }
  | { t: 'ping' }
  | { t: 'closed' }

export const cleanName = (s: string): string => [...s.replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('')

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null

export function parseGuestMsg(x: unknown): GuestMsg | null {
  if (!isObj(x)) return null
  switch (x.t) {
    case 'join':
      return typeof x.v === 'number' && typeof x.name === 'string' ? { t: 'join', v: x.v, name: cleanName(x.name) } : null
    case 'pick':
      return typeof x.round === 'number' && typeof x.turn === 'number' && (x.choice === 'go' || x.choice === 'back')
        ? { t: 'pick', round: x.round, turn: x.turn, choice: x.choice }
        : null
    case 'pong':
    case 'leave':
      return { t: x.t }
    default:
      return null
  }
}

export function parseHostMsg(x: unknown): HostMsg | null {
  if (!isObj(x)) return null
  switch (x.t) {
    case 'lobby':
      return isObj(x.lobby) && Array.isArray(x.lobby.names) ? (x as HostMsg) : null
    case 'view':
      return isObj(x.view) && Array.isArray(x.view.players) && Array.isArray(x.view.path) ? (x as HostMsg) : null
    case 'rejected':
    case 'ping':
    case 'closed':
      return x as HostMsg
    default:
      return null
  }
}
