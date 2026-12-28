import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 版號：版本取自 package.json，commit 優先用 GitHub Actions 給的 GITHUB_SHA，本機則問 git
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }
const commit = (() => {
  const sha = process.env.GITHUB_SHA
  if (sha) return sha.slice(0, 7)
  try {
    return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return 'dev' // 沒有 git（例如下載 zip）時
  }
})()

// https://vite.dev/config/
export default defineConfig({
  base: './', // 資源用相對路徑：同一份 build 放在網域根目錄或 /ocean-current-treasure/ 都能載入
  plugins: [react()],
  server: { host: true }, // 也讓同網段的手機能用 http://<電腦IP>:5173 連進來測
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __APP_COMMIT__: JSON.stringify(commit),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
})
