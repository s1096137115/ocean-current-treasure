// 加入者：只送出自己的操作，畫面完全照房主傳來的 GameView 顯示。

import Peer, { type DataConnection } from 'peerjs'
import type { Choice } from '../core'
import { PROTOCOL, parseHostMsg, type GuestMsg, type RejectReason } from './protocol'
import { SILENT_MS, peerErrorText, peerIdOf, watchSilence, type Room, type RoomState } from './room'

const JOIN_TIMEOUT_MS = 20000

const REJECT_TEXT: Record<RejectReason, string> = {
  full: '房間已經滿了',
  started: '這個房間已經開始了，請等這局結束再加入',
  version: '你和房主的遊戲版本不同，請兩邊都重新整理網頁',
}

export class GuestRoom implements Room {
  private peer: Peer
  private conn: DataConnection | null = null
  private state: RoomState
  private onChange: (s: RoomState) => void
  private lastSeen = Date.now()
  private stopWatch: () => void
  private joinTimer: ReturnType<typeof setTimeout>
  private closed = false

  constructor(code: string, name: string, onChange: (s: RoomState) => void) {
    this.onChange = onChange
    this.state = { role: 'guest', status: 'connecting', code, lobby: null, view: null, notice: '' }
    this.joinTimer = setTimeout(() => this.close('連不上房主，可能是其中一方的網路擋住了連線'), JOIN_TIMEOUT_MS)
    this.stopWatch = watchSilence(
      (now) => {
        if (this.joined && now - this.lastSeen > SILENT_MS) this.lost()
      },
      (now) => (this.lastSeen = now),
    )
    addEventListener('pagehide', this.leave)

    this.peer = new Peer()
    this.peer.on('open', () => {
      if (this.closed || this.conn) return
      const conn = this.peer.connect(peerIdOf(code), { reliable: true, serialization: 'json' })
      this.conn = conn
      conn.on('open', () => this.send({ t: 'join', v: PROTOCOL, name }))
      conn.on('data', (raw) => this.receive(raw))
      conn.on('close', () => this.lost())
    })
    this.peer.on('error', (e) => {
      // 加入之後，配對伺服器的錯誤不影響已建立的連線
      if (!this.joined) this.close(peerErrorText(e.type))
    })
  }

  choose(choice: Choice) {
    const v = this.state.view
    if (v?.phase === 'decide') this.send({ t: 'pick', round: v.round, turn: v.path.length, choice })
  }

  leave = () => {
    this.send({ t: 'leave' })
    this.close('')
  }

  setTotal() {}
  setDecideSeconds() {}
  start() {}
  next() {}

  private get joined() {
    return this.state.status === 'lobby' || this.state.status === 'playing'
  }

  private receive(raw: unknown) {
    const msg = parseHostMsg(raw)
    if (!msg || this.closed) return
    this.lastSeen = Date.now()
    switch (msg.t) {
      case 'lobby':
        clearTimeout(this.joinTimer)
        return this.update({ status: 'lobby', lobby: msg.lobby, view: null })
      case 'view':
        return this.update({ status: 'playing', view: msg.view })
      case 'ping':
        return this.send({ t: 'pong' })
      case 'rejected':
        return this.close(REJECT_TEXT[msg.reason] ?? '房主拒絕了連線')
      case 'closed':
        return this.close('房主已離開，這局結束')
    }
  }

  private lost() {
    this.close(this.joined ? '和房主的連線中斷了，這局無法繼續' : '連不上房主，請再試一次')
  }

  private send(msg: GuestMsg) {
    if (this.conn?.open) this.conn.send(msg)
  }

  private update(patch: Partial<RoomState>) {
    if (this.closed) return
    this.state = { ...this.state, ...patch }
    this.onChange(this.state)
  }

  private close(notice: string) {
    if (this.closed) return
    this.update({ status: 'closed', notice, view: null, lobby: null })
    this.closed = true
    clearTimeout(this.joinTimer)
    this.stopWatch()
    removeEventListener('pagehide', this.leave)
    setTimeout(() => this.peer.destroy(), 300) // 留時間讓 leave 送達
  }
}
