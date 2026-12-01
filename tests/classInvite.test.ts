import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { afterSignIn } from '../src/lib/account'
import { clearInvite, pendingInvite, saveInvite } from '../src/lib/classInvite'
import { rpc } from '../src/lib/supabase'
import { readDraft } from '../src/lib/onboardingDraft'

vi.mock('../src/lib/supabase', () => ({ rpc: vi.fn() }))
vi.mock('../src/lib/onboardingDraft', () => ({ clearDraft: vi.fn(), readDraft: vi.fn() }))
beforeEach(() => {
  const map = new Map<string, string>()
  vi.stubGlobal('window', {})
  vi.stubGlobal('sessionStorage', {
    setItem: (k: string, v: string) => map.set(k, v),
    getItem: (k: string) => map.get(k),
    removeItem: (k: string) => map.delete(k),
  })
  saveInvite({ code: 'STUDY7', expires: Date.now() + 60000, age: true })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})
it('returns a verified returning learner to explicit join without enrolling', async () => {
  vi.mocked(rpc).mockResolvedValue({ profile: { onboarded: true } })
  expect(await afterSignIn('/learn')).toBe('/classes/join')
  expect(pendingInvite()?.code).toBe('STUDY7')
  expect(rpc).toHaveBeenCalledTimes(1)
})
it('preserves an invite through verification and onboarding for a new learner', async () => {
  vi.mocked(rpc).mockResolvedValue({ profile: { onboarded: false } })
  expect(await afterSignIn()).toBe('/onboarding')
  vi.mocked(readDraft).mockReturnValue({
    p_exam_target: 'sat',
    p_goal: 'first',
    p_test_date: null,
    p_current: null,
    p_target: 1400,
    p_daily_goal: 12,
    p_timezone: 'UTC',
  })
  expect(await afterSignIn()).toBe('/classes/join')
  expect(pendingInvite()?.code).toBe('STUDY7')
})
it('drops expired or cancelled invites and keeps the ordinary destination', async () => {
  saveInvite({ code: 'STUDY7', expires: 1 })
  vi.mocked(rpc).mockResolvedValue({ profile: { onboarded: true } })
  expect(await afterSignIn('/practice')).toBe('/practice')
  expect(sessionStorage.getItem('pending-class-invite-v1')).toBeUndefined()
  saveInvite({ code: 'STUDY7', expires: Date.now() + 60000 })
  clearInvite()
  expect(pendingInvite()).toBeNull()
})
