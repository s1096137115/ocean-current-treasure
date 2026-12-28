# 洋流尋寶（Ocean Current Treasure）

直式手機版、推運氣＋同時決策的派對桌遊。可**單機**和 2～7 個電腦玩家對戰，也可**連線對戰**（3～8 人，不足由電腦補位）。

線上版：https://s1096137115.github.io/ocean-current-treasure/

## 執行

```bash
npm install     # 第一次，或 package.json 變動後
npm run dev     # 開發伺服器 http://localhost:5173（存檔即自動刷新）
npm run build   # 型別檢查 + 打包到 dist/
npm run preview # 本機預覽 build 結果
```

同一 Wi-Fi 下的手機可開 `npm run dev` 印出的 Network 網址直接試玩。

## 資料夾分層

```
src/
  core/   純遊戲規則（TypeScript，不碰 DOM／React／計時器）→ 日後 server 可共用
    types.ts      資料型別（GameState、Player、Card…）
    constants.ts  卡牌、災情、漂流瓶、電腦玩家等常數
    game.ts       規則：舊 state → 新 state 的純函式
    bot.ts        電腦玩家的判斷（只看公開資訊）
    view.ts       完整狀態 → 某位玩家看得到的狀態（遮蔽牌堆與未揭曉的選擇）
  flow/
    engine.ts     計時、翻牌節奏、電腦玩家；單機與房主共用
  net/    連線（PeerJS／WebRTC）
    protocol.ts   訊息格式與檢查
    room.ts       共用型別、房號、斷線偵測
    host.ts       房主：唯一權威，跑 engine 並把各自的 view 傳給每位玩家
    guest.ts      加入者：只送操作、照收到的 view 顯示
  ui/     React 畫面
    useGame.ts    單機：engine → React ≈ ViewModel
    useRoom.ts    連線：HostRoom／GuestRoom → React
    App.tsx       畫面切換、手機尺寸預覽、設定
    useVoyage.ts  海面動畫（GSAP）：遊戲階段 → 船隊動作
    components/   各區塊元件；VoyageScene 為對局的海面與船隊，HomeScene 為首頁的海面
    styles.css    樣式（沿用原型）
  main.tsx  進入點
  version.ts  版號（建置時注入的版本、commit 短碼、建置時間）
docs/prototype.html  原始單檔原型（對照用）
```

## 連線對戰

- 房主的瀏覽器就是主機，沒有自架伺服器；房主離開這局就結束，請保持畫面開著、不要鎖屏。
- 房主可在等候室選每回合的選擇時間：5、10、15、20、30 秒，預設 10 秒；逾時自動返航。單機可在遊戲中的設定調整，下一次選擇開始生效。
- 玩家斷線由電腦接手，不能重連回原座位；整局結束回等候室後可再加入。
- 配對使用 PeerJS 的免費公用伺服器。它沒有可用的中繼（TURN），部分網路（例如某些行動網路、公司網路）之間會連不上。

## 漂流瓶

除了大家平分的水滴，每輪開始會洗入一個漂流瓶，依序 5、7、8、10、12 分。翻到後留在路上，只有一人返航時才能拿走路上所有瓶子，並直接加進港口總數；多人同時返航則沒人拿，瓶子繼續留在路上。該輪結束仍沒人拿就永久移除，還沒翻到的則留在牌堆。

## 電腦玩家

電腦會記住已翻開的牌，算出下一張失敗的機率，再衡量身上與路上的水滴、漂流瓶、海上人數，以及和最高分對手的差距：領先時保守，落後時冒險。它看不到牌堆順序，也看不到別人尚未揭曉的選擇；選擇帶有隨機，不會每次相同。真人斷線後由電腦接手的座位也用同一套判斷。

權重寫在 `src/core/bot.ts`，由電腦自我對戰調整而得；改動規則、牌組或漂流瓶分數後應重新調整。

## 版號

首頁底部與設定面板會顯示 `v<版本> · <commit 短碼>`，設定裡另附建置時間，方便確認手上這份是不是最新版。

- 版本取自 `package.json` 的 `version`；要發新版就改這裡。
- commit 短碼在 GitHub Actions 上取 `GITHUB_SHA`，本機用 `git rev-parse`；沒有 git 時顯示 `dev`。
- 連線相容性另由 `src/net/protocol.ts` 的 `PROTOCOL` 檢查：訊息格式不相容時才加一，和顯示用的版號分開。

## 部署

推送到 `main` 後，`.github/workflows/deploy-pages.yml` 會自動 build 並更新線上版。
