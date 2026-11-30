const LOCAL_PROXY_PATH = '/onliner-proxy'

function isLocalProxyFlag(value: string | undefined): boolean {
  return value?.trim().toLowerCase() === 'local'
}

/** `?proxy=local` в адресной строке (удобно без правки .env). */
export function isLocalProxyFromUrlSearch(): boolean {
  if (typeof window === 'undefined') return false
  const proxy = new URLSearchParams(window.location.search).get('proxy')
  return isLocalProxyFlag(proxy ?? undefined)
}

/** Базовый URL прокси: Cloudflare Worker или `/onliner-proxy` при `local`. */
export function getOnlinerProxyBase(): string {
  const fromEnv = import.meta.env.VITE_ONLINER_PROXY_URL?.trim()

  if (isLocalProxyFlag(fromEnv) || isLocalProxyFromUrlSearch()) {
    return LOCAL_PROXY_PATH
  }

  if (!fromEnv) {
    throw new Error(
      'Не задан VITE_ONLINER_PROXY_URL. Создайте .env.dev и .env.prod (см. README и .env.example).',
    )
  }

  return fromEnv.replace(/\/$/, '')
}

export function buildOnlinerProxyRequestUrl(cleanTargetUrl: string): string {
  const encoded = encodeURIComponent(cleanTargetUrl)
  return `${getOnlinerProxyBase()}?url=${encoded}`
}