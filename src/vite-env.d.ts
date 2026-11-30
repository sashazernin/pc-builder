/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ONLINER_PROXY_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.svg?raw' {
  const content: string
  export default content
}