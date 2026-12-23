import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: './', // 資源用相對路徑：同一份 build 放在網域根目錄或 /ocean-current-treasure/ 都能載入
  plugins: [react()],
  server: { host: true }, // 也讓同網段的手機能用 http://<電腦IP>:5173 連進來測
})
