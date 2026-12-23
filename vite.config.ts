import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { host: true }, // 也讓同網段的手機能用 http://<電腦IP>:5173 連進來測
})
