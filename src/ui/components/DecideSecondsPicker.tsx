import { DECIDE_SECONDS_OPTIONS } from '../../core'

/** 每回合選擇時間；等候室與單機設定共用 */
export function DecideSecondsPicker({ value, onChange }: { value: number | undefined; onChange: (n: number) => void }) {
  return (
    <>
      <div className="lbl">每回合選擇時間（秒）</div>
      <div className="row">
        {DECIDE_SECONDS_OPTIONS.map((n) => (
          <button key={n} className={'chip num' + (value === n ? ' on' : '')} onClick={() => onChange(n)}>
            {n}
          </button>
        ))}
      </div>
    </>
  )
}
