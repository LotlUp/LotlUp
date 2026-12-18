'use client'
// shortcut: the device's own speech voice. Swap for pre-generated audio clips once a voice vendor is chosen.
export const soundOn = () => { try { return localStorage.getItem('sound') !== 'off' } catch { return true } }
export const setSound = (on: boolean) => { try { localStorage.setItem('sound', on ? 'on' : 'off') } catch {} }

export function speak(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = 0.9
  speechSynthesis.speak(u)
}
