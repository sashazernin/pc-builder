import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { htmlMetaSiteUrlPlugin } from './vite-html-meta-plugin.ts'
import { onlinerProxyDevPlugin } from './vite-onliner-proxy-plugin.js'

// https://vite.dev/config/
export default defineConfig({
  /** Локально `/`; на GitHub Pages — `VITE_BASE_PATH=/имя-репо/` в CI */
  base: process.env.VITE_BASE_PATH?.trim() || '/',
  plugins: [react(), htmlMetaSiteUrlPlugin(), onlinerProxyDevPlugin()],
})