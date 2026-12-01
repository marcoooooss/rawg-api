import { describe, expect, it } from 'vitest'
import { getSafeHttpUrl } from './url.js'

describe('getSafeHttpUrl', () => {
  it('accepts HTTP and HTTPS URLs', () => {
    expect(getSafeHttpUrl('https://games.example/image.jpg')).toBe('https://games.example/image.jpg')
    expect(getSafeHttpUrl('http://games.example/image.jpg')).toBe('http://games.example/image.jpg')
  })

  it('rejects unsupported schemes and malformed values', () => {
    expect(getSafeHttpUrl('javascript:alert(1)')).toBeNull()
    expect(getSafeHttpUrl('data:image/svg+xml,<svg/>')).toBeNull()
    expect(getSafeHttpUrl('not a url')).toBeNull()
    expect(getSafeHttpUrl(null)).toBeNull()
  })
})
