// 版號：由 vite.config.ts 在建置時注入（define），改版本請改 package.json 的 version

declare const __APP_VERSION__: string
declare const __APP_COMMIT__: string
declare const __BUILD_TIME__: string

export const APP_VERSION = __APP_VERSION__
/** 建置時的 git commit 短碼；沒有 git 時為 dev */
export const APP_COMMIT = __APP_COMMIT__
/** 建置時間（ISO 字串） */
export const BUILD_TIME = __BUILD_TIME__

/** 例：v0.1.0 · e247237 */
export const versionLabel = `v${APP_VERSION} · ${APP_COMMIT}`

/** 建置時間，依裝置時區顯示到分鐘 */
export const buildTimeLabel = new Date(BUILD_TIME).toLocaleString('zh-TW', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})
