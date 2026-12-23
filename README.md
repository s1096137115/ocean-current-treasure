# 洋流尋寶（Ocean Current Treasure）

直式手機版、推運氣＋同時決策的派對桌遊。目前為**單機版**：你和 2～7 個電腦玩家對戰。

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
    constants.ts  卡牌、危險、電腦玩家等常數
    game.ts       規則：舊 state → 新 state 的純函式
  ui/     React 畫面
    useGame.ts    把 core 串成會自己跑的流程（計時、電腦思考）≈ ViewModel
    App.tsx       版面、手機尺寸預覽、設定
    components/   各區塊元件
    styles.css    樣式（沿用原型）
  main.tsx  進入點
docs/prototype.html  原始單檔原型（對照用）
```

`net/`（多人連線）尚未建立。
