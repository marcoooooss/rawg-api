export function getSafeHttpUrl(value) {
  if (typeof value !== 'string' || value.length === 0) {
    return null
  }

  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}
