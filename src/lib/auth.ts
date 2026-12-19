// Account rules shared by the proxy and the auth screens (no browser or server APIs here).
import { OFFLINE_MESSAGE } from './session.ts'

/** Pages anyone can open: landing, age screen, account screens, legal pages and help. */
export function isPublic(path: string) {
  return path === '/' || ['/start', '/signup', '/verify', '/login', '/forgot', '/legal', '/help', '/news'].some((p) => path === p || path.startsWith(`${p}/`))
}

/** Pages that need an account. Any other unknown address falls through to "not found". A test checks that every page
 *  is in one list or the other. */
export function needsAccount(path: string) {
  return ['/learn', '/words', '/quests', '/league', '/shop', '/me', '/lesson', '/profiles', '/grownups', '/teach'].some((p) => path === p || path.startsWith(`${p}/`))
}

/** Where to go after signing in: an internal path only (never another site), otherwise the profile picker. */
export function safeNext(next: string | null | undefined) {
  // Browsers drop tabs and newlines and read "\" as "/", so "/\t/evil.example" is another site: refuse them, then make
  // sure the path really resolves on this origin.
  if (!next || !next.startsWith('/') || /[\u0000-\u001f\u007f\\]/.test(next)) return '/profiles'
  if (new URL(next, 'https://x.invalid').origin !== 'https://x.invalid') return '/profiles'
  if (isPublic(next.split('?')[0])) return '/profiles' // never back into the sign-in screens
  return next
}

/** The email is the login: trimmed and lower-cased, so "Sam@Mail.com " and "sam@mail.com" are one account. */
export const normalizeEmail = (email: string) => email.trim().toLowerCase()

export const MIN_PASSWORD = 8 // also set in Supabase Auth, so the server enforces it
export const RESEND_SECONDS = 60

/** What the address says about arriving from a link in one of our emails: a one-time code to redeem, a link that no
 *  longer works, or neither. */
export function linkArrival(search: string): 'link' | 'expired' | null {
  const q = new URLSearchParams(search)
  if (q.get('error')) return 'expired'
  return q.get('code') ? 'link' : null
}

/** Seconds until another email may be sent. */
export const cooldownLeft = (sentAt: number, now = Date.now()) => Math.max(0, Math.ceil((sentAt + RESEND_SECONDS * 1000 - now) / 1000))

/** Supabase Auth errors in plain words. Sign-in failures never say whether the email has an account. */
export function authMessage(error: { code?: string; name?: string; message: string }) {
  if (error.name === 'AuthRetryableFetchError') return OFFLINE_MESSAGE
  switch (error.code) {
    case 'invalid_credentials': return 'Email or password is incorrect.'
    case 'email_not_confirmed': return 'Verify your email first: we can send it again.'
    case 'otp_expired':
    case 'invalid_otp': return 'That code is wrong or has expired. Check it, or send a new one.'
    case 'weak_password': return `Choose a stronger password: at least ${MIN_PASSWORD} characters.`
    case 'same_password': return 'Choose a password you haven’t used for this account before.'
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit': return 'Too many attempts. Please wait a minute and try again.'
    default: return 'Something went wrong. Please try again.'
  }
}
