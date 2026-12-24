import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { DEFAULT_DECIDE_SECONDS } from '../core'
import { cleanName } from '../net/protocol'
import { GameTable } from './components/GameTable'
import { Home, Lobby, MenuHeader } from './components/Menu'
import { FRAMES, RoundEndSheet, SettingsSheet, type UiConfig } from './components/Sheets'
import { useGame } from './useGame'
import { useRoom } from './useRoom'

const NAME_KEY = 'nickname'

export default function App() {
  const [cfg, setCfg] = useState<UiConfig>({ n: 5, decideSeconds: DEFAULT_DECIDE_SECONDS, frame: '390x844', zones: false })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [caption, setCaption] = useState('')
  const [solo, setSolo] = useState(false)
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '')
  const online = useRoom()

  // 寬螢幕時把畫面縮成指定手機尺寸預覽（與原型相同邏輯）
  useEffect(() => {
    const layout = () => {
      const f = FRAMES[cfg.frame]
      const wide = innerWidth >= 600
      document.body.classList.toggle('framed', !!(f && wide))
      document.body.classList.toggle('zones', cfg.zones)
      if (f && wide) {
        const sc = Math.min(1, (innerHeight - 80) / f[1], (innerWidth - 40) / f[0])
        const r = document.documentElement.style
        r.setProperty('--pw', f[0] + 'px')
        r.setProperty('--ph', f[1] + 'px')
        r.setProperty('--sc', String(sc))
        setCaption(`預覽 ${f[0]}×${f[1]}（CSS px）· 顯示縮放 ${Math.round(sc * 100)}% · 右上齒輪可切換人數與尺寸`)
      }
    }
    layout()
    addEventListener('resize', layout)
    return () => removeEventListener('resize', layout)
  }, [cfg.frame, cfg.zones])

  // 「顯示區塊高度」除錯標籤
  useLayoutEffect(() => {
    if (!cfg.zones) return
    document.querySelectorAll<HTMLElement>('[data-zone]').forEach((z) => {
      z.dataset.zl = `${z.dataset.zone} ${z.offsetHeight}px`
    })
  })

  const openSettings = () => setSettingsOpen(true)
  const closeSettings = () => setSettingsOpen(false)
  const rename = (s: string) => {
    setName(s)
    localStorage.setItem(NAME_KEY, cleanName(s))
  }

  const settings = (leave?: { label: string; run: () => void }) =>
    settingsOpen && (
      <SettingsSheet
        cfg={cfg}
        solo={solo}
        onChange={(next) => {
          if (next.n !== cfg.n) closeSettings() // 改人數會重新開局
          setCfg(next)
        }}
        onClose={closeSettings}
        onLeave={
          leave && {
            label: leave.label,
            run: () => {
              closeSettings()
              leave.run()
            },
          }
        }
      />
    )

  const r = online.state
  let screen: ReactNode
  if (solo) {
    const leave = { label: '回首頁', run: () => setSolo(false) }
    screen = <SoloGame n={cfg.n} decideSeconds={cfg.decideSeconds} onSettings={openSettings} settings={settings(leave)} />
  } else if (r?.status === 'playing' && r.view) {
    const isHost = r.role === 'host'
    const leave = { label: isHost ? '關閉房間（這局會結束）' : '離開這局（由電腦接手）', run: online.leave }
    screen = (
      <>
        <GameTable s={r.view} onChoose={(c) => online.room.current?.choose(c)} onSettings={openSettings} />
        <Sheet>
          {settings(leave) ||
            (r.view.phase === 'end' && r.view.roundEnd && (
              <RoundEndSheet
                s={r.view}
                lastLabel="回等候室"
                onNext={isHost ? () => online.room.current?.next() : undefined}
              />
            ))}
        </Sheet>
      </>
    )
  } else if (r && r.status !== 'closed') {
    screen = (
      <>
        <MenuHeader title="等候室" onSettings={openSettings} />
        <Lobby
          code={r.code}
          lobby={r.lobby}
          isHost={r.role === 'host'}
          onTotal={(n) => online.room.current?.setTotal(n)}
          onDecideSeconds={(n) => online.room.current?.setDecideSeconds(n)}
          onStart={() => online.room.current?.start()}
          onLeave={online.leave}
        />
        <Sheet>{settings()}</Sheet>
      </>
    )
  } else {
    screen = (
      <>
        <MenuHeader title="" onSettings={openSettings} />
        <Home
          name={name}
          notice={r?.notice ?? ''}
          onName={rename}
          onSolo={() => {
            online.leave()
            setSolo(true)
          }}
          onHost={() => online.host(cleanName(name))}
          onJoin={(code) => online.join(code, cleanName(name))}
        />
        <Sheet>{settings()}</Sheet>
      </>
    )
  }

  return (
    <div className="stage">
      <div className="wrap">
        <div className="phone">{screen}</div>
      </div>
      <p className="cap">{caption}</p>
    </div>
  )
}

function Sheet({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <div className="sheet">
      <div className="sh">{children}</div>
    </div>
  )
}

function SoloGame({
  n,
  decideSeconds,
  onSettings,
  settings,
}: {
  n: number
  decideSeconds: number
  onSettings: () => void
  settings: ReactNode
}) {
  const { view: s, choose, nextRound } = useGame(n, decideSeconds)
  if (!s) return null
  return (
    <>
      <GameTable s={s} onChoose={choose} onSettings={onSettings} />
      <Sheet>{settings || (s.phase === 'end' && s.roundEnd && <RoundEndSheet s={s} onNext={nextRound} />)}</Sheet>
    </>
  )
}
