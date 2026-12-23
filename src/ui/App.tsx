import { useEffect, useLayoutEffect, useState } from 'react'
import { useGame } from './useGame'
import { GearIcon } from './icons'
import { Actions, MyStatus, Path, Players } from './components/GameScreen'
import { FRAMES, RoundEndSheet, SettingsSheet, type UiConfig } from './components/Sheets'

export default function App() {
  const [cfg, setCfg] = useState<UiConfig>({ n: 5, frame: '390x844', zones: false })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [caption, setCaption] = useState('')
  const { state: s, choose, nextRound } = useGame(cfg.n)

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

  const onCfgChange = (next: UiConfig) => {
    if (next.n !== cfg.n) setSettingsOpen(false) // 改人數會重新開局
    setCfg(next)
  }

  const sheet = settingsOpen ? (
    <SettingsSheet cfg={cfg} onChange={onCfgChange} onClose={() => setSettingsOpen(false)} />
  ) : s.phase === 'end' && s.roundEnd ? (
    <RoundEndSheet s={s} onNext={nextRound} />
  ) : null

  return (
    <div className="stage">
      <div className="wrap">
        <div className="phone">
          <header data-zone="回合列" id="zTop">
            <div className="t">
              第 <span className="num">{s.round}</span> 輪／共 {s.config.rounds} 輪
              <small>
                第 <span className="num">{s.path.length}</span> 張卡 · 牌堆 <span className="num">{s.deck.length}</span>
              </small>
            </div>
            <button className="gear" aria-label="設定" onClick={() => setSettingsOpen(true)}>
              <GearIcon />
            </button>
          </header>
          <Players s={s} />
          <Path s={s} />
          <MyStatus s={s} />
          <Actions s={s} onChoose={choose} />
          {sheet && (
            <div className="sheet">
              <div className="sh">{sheet}</div>
            </div>
          )}
        </div>
      </div>
      <p className="cap">{caption}</p>
    </div>
  )
}
