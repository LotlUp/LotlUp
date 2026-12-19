import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { authMessage, cooldownLeft, isPublic, needsAccount, normalizeEmail, safeNext, linkArrival } from '../src/lib/auth'

describe('route rules', () => {
  it('keeps only the landing, age, account, legal and help screens public', () => {
    for (const p of ['/', '/start', '/signup', '/verify', '/login', '/forgot', '/legal/terms', '/help']) expect(isPublic(p), p).toBe(true)
    for (const p of ['/learn', '/lesson', '/profiles', '/grownups', '/teach', '/shop', '/league', '/loginx']) expect(isPublic(p), p).toBe(false)
  })

  it('guards every page that is not public, and lets unknown addresses reach "not found"', () => {
    const pages = readdirSync(new URL('../src/app', import.meta.url), { recursive: true, encoding: 'utf8' })
      .filter((f) => /(^|\/)page\.tsx$/.test(f))
      .map((f) => `/${f.replace(/\/?page\.tsx$/, '').replace(/\([^)]*\)\/?/g, '')}`)
    expect(pages.length).toBeGreaterThan(15)
    for (const p of pages) expect(isPublic(p) !== needsAccount(p), p).toBe(true)
    for (const p of ['/nope', '/learnx', '/loginx']) expect(needsAccount(p), p).toBe(false)
  })

  it('only returns to internal app pages after signing in', () => {
    expect(safeNext('/learn?x=1')).toBe('/learn?x=1')
    for (const bad of [null, '', 'https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '/learn\r\nX: y', '/\t/evil.example', '/\n/evil.example', '/\\/evil.example',
      '/login', '/signup', '/verify', '/forgot']) expect(safeNext(bad), String(bad)).toBe('/profiles')
  })
})

describe('account rules', () => {
  it('treats emails case- and space-insensitively', () => {
    expect(normalizeEmail('  Sam.Lee@Example.COM ')).toBe('sam.lee@example.com')
  })

  it('waits 60 seconds between codes', () => {
    expect(cooldownLeft(1_000_000, 1_000_000)).toBe(60)
    expect(cooldownLeft(1_000_000, 1_059_500)).toBe(1)
    expect(cooldownLeft(1_000_000, 1_060_000)).toBe(0)
  })

  it('never says whether an email has an account', () => {
    expect(authMessage({ code: 'invalid_credentials', message: 'Invalid login credentials' })).toBe('Email or password is incorrect.')
    expect(authMessage({ code: 'otp_expired', message: 'Token has expired or is invalid' })).toMatch(/wrong or has expired/)
    expect(authMessage({ message: 'Database error: users_email_key for x@y.com' })).toBe('Something went wrong. Please try again.')
  })
})

describe('a dropped connection', () => {
  it('is explained in plain words', () => {
    expect(authMessage({ name: 'AuthRetryableFetchError', message: 'Failed to fetch' })).toMatch(/Check the internet/)
  })
})

describe('arriving from an email link', () => {
  it('tells a fresh link, a dead link and an ordinary visit apart', () => {
    expect(linkArrival('?code=abc123')).toBe('link')
    expect(linkArrival('?error=access_denied&error_code=otp_expired')).toBe('expired')
    expect(linkArrival('?next=%2Flearn')).toBeNull()
    expect(linkArrival('')).toBeNull()
  })
})
