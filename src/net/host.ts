// 房主：整個房間唯一的權威。規則、倒數、電腦玩家都在這裡跑，加入者只會收到各自的 GameView。

import Peer, { type DataConnection } from 'peerjs'
import {
  DECIDE_SECONDS_OPTIONS,
  DEFAULT_DECIDE_SECONDS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  fillSeats,
  toView,
  type Choice,
} from '../core'
import { GameEngine } from '../flow/engine'
import { PROTOCOL, parseGuestMsg, type HostMsg, type LobbyInfo } from './protocol'
import { SILENT_MS, newCode, peerErrorText, peerIdOf, watchSilence, type Room, type RoomState } from './room'

interface Member {
  name: string
  /** 房主自己沒有連線 */
  conn: DataConnection | null
  lastSeen: number
  /** 這局的座位（= Player.id） */
  seat: number
}

const HOST_SEAT = 0
const MAX_CODE_TRIES = 5

export class HostRoom implements Room {
  private peer!: Peer
  private members: Member[]
  private total = 4
  private decideSeconds = DEFAULT_DECIDE_SECONDS
  private engine: GameEngine | null = null
  private state: RoomState
  private onChange: (s: RoomState) => void
  private stopWatch: () => void
  private closed = false

  constructor(name: string, onChange: (s: RoomState) => void) {
    this.onChange = onChange
    this.members = [{ name, conn: null, lastSeen: 0, seat: HOST_SEAT }]
    this.state = { role: 'host', status: 'connecting', code: '', lobby: null, view: null, notice: '' }
    this.stopWatch = watchSilence(
      (now) => {
        for (const m of [...this.members]) {
          if (!m.conn) continue
          if (now - m.lastSeen > SILENT_MS) this.drop(m)
          else this.send(m.conn, { t: 'ping' })
        }
      },
      (now) => this.members.forEach((m) => (m.lastSeen = now)),
    )
    addEventListener('pagehide', this.leave)
    this.open(1)
  }

  choose(c: Choice) {
    this.engine?.pick(HOST_SEAT, c)
  }

  setTotal(n: number) {
    if (this.engine) return
    this.total = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, this.members.length, n))
    this.syncLobby()
  }

  setDecideSeconds(n: number) {
    if (this.engine || !DECIDE_SECONDS_OPTIONS.includes(n)) return
    this.decideSeconds = n
    this.syncLobby()
  }

  start() {
    if (this.engine || this.state.status !== 'lobby' || this.members.length < 2) return
    this.members.forEach((m, i) => (m.seat = i))
    this.engine = new GameEngine(
      fillSeats(
        this.members.map((m) => m.name),
        this.total,
      ),
      (s) => {
        this.members.forEach((m) => {
          if (m.conn) this.send(m.conn, { t: 'view', view: toView(s, m.seat) })
        })
        this.update({ status: 'playing', view: toView(s, HOST_SEAT) })
      },
      { decideSeconds: this.decideSeconds },
    )
    this.engine.startRound()
  }

  /** 下一輪；整局結束時則全員回等候室，斷線的人可以重新加入 */
  next() {
    const s = this.engine?.state
    if (!s || s.phase !== 'end') return
    if (!s.roundEnd?.isLastRound) return this.engine!.startRound()
    this.engine!.dispose()
    this.engine = null
    this.update({ status: 'lobby', view: null })
    this.syncLobby()
  }

  // 箭頭函式：要能直接當事件監聽器註冊與移除
  leave = () => {
    this.close('')
  }

  private open(attempt: number) {
    const code = newCode()
    const peer = new Peer(peerIdOf(code))
    this.peer = peer
    let opened = false
    peer.on('open', () => {
      if (this.closed || opened) return
      opened = true
      this.update({ status: 'lobby', code })
      this.syncLobby()
    })
    peer.on('connection', (conn) => this.accept(conn))
    peer.on('error', (e) => {
      if (this.closed || this.peer !== peer) return
      if (e.type === 'unavailable-id' && !opened && attempt < MAX_CODE_TRIES) {
        peer.destroy()
        this.open(attempt + 1)
      } else if (!opened) this.close(peerErrorText(e.type))
      // 開房後的錯誤只影響配對或單一連線，既有玩家不受影響
    })
    // 與配對伺服器斷線時既有玩家仍連著；重連只是為了讓新的人還能加入
    peer.on('disconnected', () => {
      setTimeout(() => {
        if (!this.closed && this.peer === peer && opened && peer.disconnected && !peer.destroyed) peer.reconnect()
      }, 3000)
    })
  }

  private accept(conn: DataConnection) {
    let member: Member | null = null
    const giveUp = setTimeout(() => conn.close(), 10000) // 連上卻一直不送 join

    conn.on('data', (raw) => {
      const msg = parseGuestMsg(raw)
      if (!msg || this.closed) return
      if (member) member.lastSeen = Date.now()

      if (msg.t === 'join' && !member) {
        clearTimeout(giveUp)
        const reason =
          msg.v !== PROTOCOL
            ? 'version'
            : this.engine
              ? 'started'
              : this.members.length >= MAX_PLAYERS
                ? 'full'
                : null
        if (reason) {
          this.send(conn, { t: 'rejected', reason })
          setTimeout(() => conn.close(), 1000) // 留時間讓拒絕原因送達
          return
        }
        member = { name: this.uniqueName(msg.name || '玩家'), conn, lastSeen: Date.now(), seat: -1 }
        this.members.push(member)
        this.total = Math.max(this.total, this.members.length)
        this.syncLobby()
      } else if (msg.t === 'pick' && member && this.engine && this.members.includes(member)) {
        const s = this.engine.state
        if (msg.round === s.round && msg.turn === s.path.length) this.engine.pick(member.seat, msg.choice)
      } else if (msg.t === 'leave' && member) {
        this.drop(member)
      }
    })
    const gone = () => {
      clearTimeout(giveUp)
      if (member) this.drop(member)
    }
    conn.on('close', gone)
    conn.on('error', gone)
  }

  /** 等候室中離開就釋出座位；對局中離開由電腦接手 */
  private drop(m: Member) {
    if (this.closed || !this.members.includes(m)) return
    this.members = this.members.filter((x) => x !== m)
    m.conn?.close()
    if (this.engine) this.engine.takeOver(m.seat)
    else this.syncLobby()
  }

  private uniqueName(name: string): string {
    const used = new Set(this.members.map((m) => m.name))
    let result = name
    for (let i = 2; used.has(result); i++) result = `${name}${i}`
    return result
  }

  private syncLobby() {
    if (this.closed || this.engine || this.state.status !== 'lobby') return
    const lobbyOf = (myIndex: number): LobbyInfo => ({
      names: this.members.map((m) => m.name),
      myIndex,
      total: this.total,
      decideSeconds: this.decideSeconds,
    })
    this.members.forEach((m, i) => {
      if (m.conn) this.send(m.conn, { t: 'lobby', lobby: lobbyOf(i) })
    })
    this.update({ lobby: lobbyOf(0) })
  }

  private send(conn: DataConnection, msg: HostMsg) {
    if (conn.open) conn.send(msg)
  }

  private update(patch: Partial<RoomState>) {
    if (this.closed) return
    this.state = { ...this.state, ...patch }
    this.onChange(this.state)
  }

  private close(notice: string) {
    if (this.closed) return
    this.members.forEach((m) => m.conn && this.send(m.conn, { t: 'closed' }))
    this.update({ status: 'closed', notice, view: null, lobby: null })
    this.closed = true
    this.stopWatch()
    this.engine?.dispose()
    removeEventListener('pagehide', this.leave)
    const peer = this.peer
    setTimeout(() => peer.destroy(), 300) // 留時間讓 closed 送達
  }
}

