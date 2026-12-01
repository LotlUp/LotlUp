const key = 'pending-class-invite-v1'
export const codePattern = /^[A-HJ-NP-Z2-9]{6}$/
export type Invite = { code: string; expires: number; age?: boolean }

export function clearInvite() {
  if (typeof window !== 'undefined') sessionStorage.removeItem(key)
}
export function saveInvite(invite: Invite) {
  sessionStorage.setItem(key, JSON.stringify(invite))
}
export function pendingInvite(): Invite | null {
  if (typeof window === 'undefined') return null
  try {
    const invite = JSON.parse(sessionStorage.getItem(key) || 'null')
    if (invite && codePattern.test(invite.code) && invite.expires > Date.now()) return invite
  } catch {}
  clearInvite()
  return null
}
export function inviteDestination(fallback: string) {
  return pendingInvite() ? '/classes/join' : fallback
}
