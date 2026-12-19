'use client'
import { Loading } from '@/components/Loading'
import { useCallback, useEffect, useState } from 'react'
import { Axolotl, COLORS } from '@/components/Axolotl'
import { useLearner } from '@/components/Learner'
import { Alert, Button, Card, LoadError, Screen, Coin } from '@/components/ui'
import type { Outfit } from '@/lib/learner'
import { rpc } from '@/lib/supabase'

type Item = { code: string; slot: keyof Outfit | 'freeze'; price: number; owned: boolean }
type Shop = { coins: number; freezes: number; color: string; outfit: Outfit; items: Item[] }
const SLOTS = [['hat', 'Hats'], ['face', 'Glasses and masks'], ['neck', 'Neckwear'], ['background', 'Backgrounds']] as const
const label = (code: string) => code.split('_').reverse().join(' ').replace(/^./, (c) => c.toUpperCase())
const NAMES: Record<string, string> = { party_hat: 'Party hat', crown_flowers: 'Flower crown', wizard_hat: 'Wizard hat', pirate_hat: 'Pirate hat',
  round_glasses: 'Round glasses', star_glasses: 'Star glasses', snorkel: 'Snorkel', bow_tie: 'Bow tie', scarf: 'Scarf', medal: 'Medal',
  bubbles: 'Bubbles', seaweed: 'Seaweed', night_sky: 'Night sky',
  beanie: 'Beanie', headphones: 'Headphones', heart_glasses: 'Heart glasses', necklace: 'Bead necklace', sunset: 'Sunset', rainbow: 'Rainbow' }

export default function ShopPage() {
  const { id, refresh } = useLearner()
  const [shop, setShop] = useState<Shop>()
  const [error, setError] = useState('') // a purchase or change that didn't work
  const [loadError, setLoadError] = useState('')
  const [asking, setAsking] = useState<string>() // the item waiting for a "yes" before coins are spent
  const [buying, setBuying] = useState(false)
  const [armed, setArmed] = useState<string>() // the item whose "yes" may now be tapped
  const load = useCallback(() => rpc<Shop>('get_shop', { p_learner: id }).then((s) => { setShop(s); setLoadError('') }, (e) => setLoadError(e.message)), [id])
  useEffect(() => {
    void load()
    // Next keeps hidden pages alive: don't come back to an old warning or a half-made purchase.
    return () => { setError(''); setAsking(undefined) }
  }, [load])
  // "Yes" starts switched off, so the second tap of a double tap can't spend coins, whatever the layout puts under it.
  useEffect(() => {
    if (!asking) return
    const t = setTimeout(() => setArmed(asking), 500)
    return () => { clearTimeout(t); setArmed(undefined) }
  }, [asking])
  const retry = () => { setLoadError(''); void load() }

  async function act(fn: string, args: Record<string, unknown>) {
    setError('')
    try { await rpc(fn, { p_learner: id, ...args }) } catch (e) { setError((e as Error).message) }
    await Promise.all([load(), refresh()])
  }
  async function buy(code: string) {
    setBuying(true)
    await act('buy_item', { p_code: code })
    setBuying(false)
    setAsking(undefined)
  }
  if (!shop) return <Screen>{loadError ? <LoadError title="Couldn’t open the shop" message={loadError} onRetry={retry} /> : <Loading />}</Screen>

  const confirmBuy = (code: string, name: string, price: number) => (
    <div role="group" aria-label={`Buy ${name}?`} className="mt-auto w-full space-y-2">
      <p className="font-bold">Spend <Coin /> {price}<span className="sr-only"> coins on {name}</span>?</p>
      <Button variant="success" className="w-full" disabled={buying || armed !== code} onClick={() => buy(code)}>Yes, buy it</Button>
      <Button variant="secondary" className="w-full" disabled={buying} autoFocus onClick={() => setAsking(undefined)}>No</Button>
    </div>
  )

  return (
    <Screen className="space-y-4">
      <h1 className="sr-only">Shop</h1>
      <div className="flex flex-col items-center gap-2">
        <Axolotl size={200} color={shop.color} outfit={shop.outfit} />
        <p className="text-xl font-bold"><Coin /> {shop.coins} coins</p>
        <p className="text-sm text-text-muted">Coins are earned by learning. Nothing here costs real money.</p>
      </div>
      {loadError && <LoadError title="Couldn’t update the shop" message={loadError} onRetry={retry} />}
      {error && <Alert title="That didn’t work">{error}</Alert>}
      <Card>
        <h2 className="mb-2 font-bold">Color</h2>
        <div className="flex flex-wrap gap-3">
          {Object.keys(COLORS).map((c) => (
            <button key={c} onClick={() => act('set_look', { p_slot: 'color', p_value: c })} aria-pressed={shop.color === c} aria-label={c}
              className={`size-12 rounded-full border-4 ${shop.color === c ? 'border-text' : 'border-transparent'}`} style={{ background: `var(--${COLORS[c][0]})` }} />
          ))}
        </div>
      </Card>
      {SLOTS.map(([slot, title]) => (
        <section key={slot}>
          <h2 className="mb-2 text-lg font-bold">{title}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {shop.items.filter((i) => i.slot === slot).map((i) => {
              const on = shop.outfit[slot] === i.code
              const name = NAMES[i.code] ?? label(i.code)
              return (
                <li key={i.code}>
                  <Card className="flex h-full flex-col items-center gap-2 text-center">
                    <Axolotl size={90} color={shop.color} outfit={{ [slot]: i.code }} still label="" />
                    <p className="font-semibold">{name}</p>
                    {i.owned
                      ? <Button variant={on ? 'success' : 'secondary'} className="mt-auto w-full" aria-pressed={on} onClick={() => act('set_look', { p_slot: slot, p_value: on ? null : i.code })}>{on ? 'Wearing' : 'Wear'}<span className="sr-only"> {name}</span></Button>
                      : asking === i.code ? confirmBuy(i.code, name, i.price)
                        : <Button className="mt-auto w-full" disabled={shop.coins < i.price} onClick={() => setAsking(i.code)}><span className="sr-only">Buy {name} for </span><Coin /> {i.price}<span className="sr-only"> coins</span></Button>}
                  </Card>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <Card className="space-y-2">
        <h2 className="font-bold">❄️ Streak freeze</h2>
        <p className="text-text-muted">Keeps your streak if you miss one day. You have {shop.freezes} of 2.</p>
        {shop.items.filter((i) => i.slot === 'freeze').map((i) => (
          asking === i.code ? <div key={i.code} className="text-center">{confirmBuy(i.code, 'a streak freeze', i.price)}</div>
            : <Button key={i.code} disabled={shop.freezes >= 2 || shop.coins < i.price} onClick={() => setAsking(i.code)}><span className="sr-only">Streak freeze: </span>Get one for <Coin /> {i.price}<span className="sr-only"> coins</span></Button>
        ))}
      </Card>
    </Screen>
  )
}
