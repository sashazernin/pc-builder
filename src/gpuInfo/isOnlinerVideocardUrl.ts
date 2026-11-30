export function isOnlinerVideocardUrl(url: string | null | undefined): boolean {
  const trimmed = url?.trim()
  if (!trimmed) return false
  try {
    return /\/videocard\//i.test(new URL(trimmed).pathname)
  } catch {
    return false
  }
}