import { useState } from 'react'
import { DECIDE_SECONDS_OPTIONS, MAX_PLAYERS, MIN_PLAYERS, fillSeats } from '../../core'
import { NAME_MAX, cleanName, type LobbyInfo } from '../../net/protocol'
import { CODE_LENGTH, cleanCode } from '../../net/room'
import { GearIcon } from '../icons'

export function MenuHeader({ title, onSettings }: { title: string; onSettings: () => void }) {
  return (
    <header>
      <div className="t">{title}</div>
      <button className="gear" aria-label="設定" onClick={onSettings}>
        <GearIcon />
      </button>
    </header>
  )
}

export function Home({
  name,
  notice,
  onName,
  onSolo,
  onHost,
  onJoin,
}: {
  name: string
  notice: string
  onName: (s: string) => void
  onSolo: () => void
  onHost: () => void
  onJoin: (code: string) => void
}) {
  const [code, setCode] = useState('')
  const named = !!cleanName(name)
  return (
    <main className="menu">
      <h1>洋流尋寶</h1>
      {notice && (
        <div className="msg hot" role="alert">
          {notice}
        </div>
      )}
      <button className="primary" onClick={onSolo}>
        單機（和電腦玩）
      </button>
      <hr />
      <label className="lbl" htmlFor="nick">
        你的暱稱（最多 {NAME_MAX} 個字）
      </label>
      {/* 不設 maxLength：注音等輸入法組字中會被截斷，送出時再裁切 */}
      <input id="nick" value={name} autoComplete="off" onChange={(e) => onName(e.target.value)} />
      <button className="primary" disabled={!named} onClick={onHost}>
        建立房間
      </button>
      <form
        className="join"
        onSubmit={(e) => {
          e.preventDefault()
          if (named && code.length === CODE_LENGTH) onJoin(code)
        }}
      >
        <input
          className="num"
          aria-label="房號"
          placeholder={`${CODE_LENGTH} 碼房號`}
          value={code}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(e) => setCode(cleanCode(e.target.value))}
        />
        <button className="secondary" type="submit" disabled={!named || code.length !== CODE_LENGTH}>
          加入
        </button>
      </form>
      {!named && <p className="note">連線對戰要先填暱稱。</p>}
    </main>
  )
}

export function Lobby({
  code,
  lobby,
  isHost,
  onTotal,
  onDecideSeconds,
  onStart,
  onLeave,
}: {
  code: string
  lobby: LobbyInfo | null
  isHost: boolean
  onTotal: (n: number) => void
  onDecideSeconds: (n: number) => void
  onStart: () => void
  onLeave: () => void
}) {
  if (!lobby) {
    return (
      <main className="menu">
        <p className="waiting">{isHost ? '正在建立房間…' : `正在加入房間 ${code}…`}</p>
        <button className="secondary" onClick={onLeave}>
          取消
        </button>
      </main>
    )
  }
  const { names, myIndex, total, decideSeconds } = lobby
  const counts = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i)
  return (
    <main className="menu">
      <div className="code">
        <small>房號</small>
        <b className="num">{code}</b>
      </div>
      <ul className="seats">
        {fillSeats(names, total).map((p, i) => (
          <li key={i} className={p.bot ? 'bot' : ''}>
            <div className="av" style={{ background: p.color }}>
              {p.name.slice(0, 1)}
            </div>
            <span>{p.name}</span>
            <small>{[i === 0 && '房主', i === myIndex && '你', p.bot && '電腦'].filter(Boolean).join('・')}</small>
          </li>
        ))}
      </ul>
      {isHost ? (
        <>
          <div className="lbl">總人數（不足由電腦補位）</div>
          <div className="row">
            {counts.map((n) => (
              <button
                key={n}
                className={'chip num' + (total === n ? ' on' : '')}
                disabled={n < names.length}
                onClick={() => onTotal(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="lbl">每回合選擇時間（秒）</div>
          <div className="row">
            {DECIDE_SECONDS_OPTIONS.map((n) => (
              <button
                key={n}
                className={'chip num' + (decideSeconds === n ? ' on' : '')}
                onClick={() => onDecideSeconds(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="note">遊戲在你的裝置上進行，請保持這個畫面開著，不要鎖屏或切到別的 App。</p>
          <button className="primary" disabled={names.length < 2} onClick={onStart}>
            {names.length < 2 ? '等待其他人加入…' : '開始遊戲'}
          </button>
        </>
      ) : (
        <>
          {decideSeconds !== undefined && <p className="waiting">每回合選擇時間 {decideSeconds} 秒</p>}
          <p className="waiting">等房主開始遊戲…</p>
        </>
      )}
      <button className="secondary" onClick={onLeave}>
        {isHost ? '關閉房間' : '離開房間'}
      </button>
    </main>
  )
}
