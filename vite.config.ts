import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { onlinerProxyDevPlugin } from './vite-onliner-proxy-plugin.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), onlinerProxyDevPlugin()],
})