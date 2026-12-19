'use client'
// Signed-in play screens: loads the active profile's numbers and frames the page with the navigation.
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { activeLearner, setActiveLearner, type Home, type Outfit } from '@/lib/learner'
import { nickname } from '@/lib/names'
import { requireUser, rpc } from '@/lib/supabase'
import { Axolotl } from './Axolotl'
import { Loading } from './Loading'
import { NavIcon, type NavName } from './NavIcon'
import { Alert, Button, Flame, Screen, Coin } from './ui'

type Look = { color: string; outfit: Outfit; coins: number }
type Ctx = { id: string; home: Home; look: Look; refresh: () => Promise<void> }
const LearnerContext = createContext<Ctx | null>(null)
export const useLearner = () => useContext(LearnerContext)!

const NAV: [string, string, NavName][] = [
  ['/learn', 'Learn', 'learn'], ['/words', 'Words', 'words'], ['/quests', 'Events', 'events'], ['/league', 'League', 'league'], ['/shop', 'Shop', 'shop'], ['/me', 'Me', 'me'],
]

export function LearnerShell({ children }: { children: ReactNode }) {
  const router = useRouter()
  const path = usePathname()
  const [state, setState] = useState<Omit<Ctx, 'refresh'>>()
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      await requireUser()
      const id = activeLearner()
      if (!id) return router.replace('/profiles')
      const [home, look] = await Promise.all([rpc<Home>('get_home', { p_learner: id }), rpc<Look>('get_shop', { p_learner: id })])
      setState({ id, home, look })
      setError('')
    } catch (e) {
      const message = (e as Error).message
      if (/profile not found/.test(message)) { setActiveLearner(null); return router.replace('/profiles') }
      setError(message)
    }
  }, [router])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request returns
    void refresh()
    // Next keeps hidden layouts alive: forget this player on leaving, so the next one never sees their screen.
    return () => { setState(undefined); setError('') }
  }, [refresh])

  // Only take over the screen when there is nothing to show. A failed refresh leaves the page up, with its own message.
  if (error && !state) return <Screen><Alert title="Something went wrong">{error}</Alert><Button className="mt-4" onClick={() => { setError(''); void refresh() }}>Try again</Button></Screen>
  if (!state) return <Screen className="flex flex-col"><Loading /></Screen>
  const { home, look } = state
  const busy = path === '/lesson' // no navigation in the middle of a lesson

  return (
    <LearnerContext.Provider value={{ ...state, refresh }}>
      {!busy && (
        <>
          <header className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-surface px-4 py-2 shadow-card">
            <Link href="/me" className="flex items-center gap-2 font-extrabold"><Axolotl size={40} color={look.color} outfit={look.outfit} still />{nickname(home.adj, home.animal)}</Link>
            <p className="flex items-center gap-2 text-sm font-extrabold">
              <span className="flex items-center gap-1 rounded-full bg-surface-muted px-3 py-1.5"><Flame className="size-5 text-pink-strong" />{home.streak}<span className="sr-only"> day streak</span></span>
              <span className="rounded-full bg-surface-muted px-3 py-1.5"><Coin /> {look.coins}<span className="sr-only"> coins</span></span>
            </p>
          </header>
          <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 bg-sidebar pb-[env(safe-area-inset-bottom)] shadow-card">
            <ul className="mx-auto grid max-w-xl grid-cols-6">
              {NAV.map(([href, label, icon]) => (
                <li key={href}>
                  <Link href={href} aria-current={path === href ? 'page' : undefined} className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-extrabold">
                    <span className={`grid h-8 w-12 place-items-center rounded-full ${path === href ? 'bg-nav-active ring-2 ring-nav-active-border' : ''}`}><NavIcon name={icon} /></span>{label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </>
      )}
      <div className={`flex flex-1 flex-col ${busy ? '' : 'pb-24'}`}>{children}</div>
    </LearnerContext.Provider>
  )
}
