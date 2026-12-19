'use client'
import { Loading } from '@/components/Loading'
import { useCallback, useEffect, useState } from 'react'
import { Axolotl, COLORS } from '@/components/Axolotl'
import { useLearner } from '@/components/Learner'
import { Alert, Button, Card, Screen, Coin } from '@/components/ui'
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
  const [error, setError] = useState('')
  const load = useCallback(() => rpc<Shop>('get_shop', { p_learner: id }).then(setShop, (e) => setError(e.message)), [id])
  useEffect(() => { void load() }, [load])

  async function act(fn: string, args: Record<string, unknown>) {
    setError('')
    try { await rpc(fn, { p_learner: id, ...args }) } catch (e) { setError((e as Error).message) }
    await Promise.all([load(), refresh()])
  }
  if (!shop) return <Screen>{error ? <Alert title="Couldn’t open the shop">{error}</Alert> : <Loading />}</Screen>

  return (
    <Screen className="space-y-4">
      <h1 className="sr-only">Shop</h1>
      <div className="flex flex-col items-center gap-2">
        <Axolotl size={200} color={shop.color} outfit={shop.outfit} />
        <p className="text-xl font-bold"><Coin /> {shop.coins} coins</p>
        <p className="text-sm text-text-muted">Coins are earned by learning. Nothing here costs real money.</p>
      </div>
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
              return (
                <li key={i.code}>
                  <Card className="flex h-full flex-col items-center gap-2 text-center">
                    <Axolotl size={90} color={shop.color} outfit={{ [slot]: i.code }} still label="" />
                    <p className="font-semibold">{NAMES[i.code] ?? label(i.code)}</p>
                    {i.owned
                      ? <Button variant={on ? 'success' : 'secondary'} className="mt-auto w-full" aria-pressed={on} onClick={() => act('set_look', { p_slot: slot, p_value: on ? null : i.code })}>{on ? 'Wearing' : 'Wear'}</Button>
                      : <Button className="mt-auto w-full" disabled={shop.coins < i.price} onClick={() => act('buy_item', { p_code: i.code })}><Coin /> {i.price}<span className="sr-only"> coins</span></Button>}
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
          <Button key={i.code} disabled={shop.freezes >= 2 || shop.coins < i.price} onClick={() => act('buy_item', { p_code: i.code })}>Get one for <Coin /> {i.price}</Button>
        ))}
      </Card>
    </Screen>
  )
}
