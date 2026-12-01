'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { action, panel, field, useClassAction } from '@/components/ClassPilot'
import { Button } from '@/components/ui'
import { clearInvite, pendingInvite } from '@/lib/classInvite'
import { rpc } from '@/lib/supabase'

type Decision = { eligible: boolean; policy_version: number }
export default function Join() {
  const router = useRouter()
  const [decision, setDecision] = useState<Decision | null>()
  const [code, setCode] = useState(() => pendingInvite()?.code ?? '')
  const [expires, setExpires] = useState(() => pendingInvite()?.expires ?? 0)
  const [alias, setAlias] = useState('')
  const { busy, message, perform, setMessage } = useClassAction()
  useEffect(() => {
    rpc<Decision | null>('get_class_eligibility')
      .then(setDecision)
      .catch((e) => setMessage(e.message))
  }, [setMessage])
  useEffect(() => {
    if (!expires) return
    const timer = setTimeout(
      () => {
        clearInvite()
        setCode('')
        setExpires(0)
        setMessage('Your invitation expired. Enter a current class code.')
      },
      Math.max(0, expires - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [expires, setMessage])
  const record = (age: boolean) =>
    perform(async () =>
      setDecision(await rpc('record_class_eligibility', { p_is_13_or_older: age, p_policy_version: 1 })),
    )
  return (
    <>
      <Link href="/classes" onClick={clearInvite} className={action}>
        ← My classes
      </Link>
      <h1 className="text-3xl font-bold">Join a class</h1>
      {message && <p role="alert">{message}</p>}
      {decision === undefined ? (
        <p>Loading…</p>
      ) : decision === null ? (
        <section className={panel}>
          <h2 className="text-xl font-bold">Are you 13 or older?</h2>
          <p>Your answer is saved for this account. We don’t ask for your birth date.</p>
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy} onClick={() => record(true)}>
              Yes, I am 13 or older
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => record(false)}>
              No, I am under 13
            </Button>
          </div>
        </section>
      ) : !decision.eligible || decision.policy_version !== 1 ? (
        <section className={panel}>
          <h2 className="font-bold">Class enrollment unavailable</h2>
          <p>You must be 13 or older and have a current age eligibility record to join a class.</p>
        </section>
      ) : (
        <form
          className={panel}
          onSubmit={(e) => {
            e.preventDefault()
            perform(async () => {
              if (expires && !pendingInvite()) {
                setCode('')
                throw Error('Invitation expired. Enter a current code.')
              }
              const result = await rpc<{ ok: boolean; class_id: string }>('join_class', {
                p_code: code,
                p_alias: alias || null,
              })
              if (!result.ok) throw Error('This code is unavailable. Check with your teacher or try again later.')
              clearInvite()
              router.replace('/classes/' + result.class_id)
            })
          }}
        >
          <label className="block font-semibold">
            Class code
            <input
              required
              pattern="[A-HJ-NP-Za-hj-np-z2-9]{6}"
              maxLength={6}
              className={field}
              autoCapitalize="characters"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </label>
          <label className="block font-semibold">
            Class nickname (optional)
            <input
              className={field}
              maxLength={32}
              pattern="[^@]+"
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
            />
          </label>
          <p>
            Your nickname is the only name classmates see. Leave it blank for a generated nickname. Avoid using
            your email.
          </p>
          <p className="text-sm text-text-muted">
            Class members will be hidden from public leagues when that privacy feature launches. During this pilot,
            joining alone does not hide your public league entry.
          </p>
          <div className="flex items-center gap-4">
            <Button disabled={busy}>Join</Button>
            <Link href="/classes" className={action} onClick={clearInvite}>
              Cancel
            </Link>
          </div>
        </form>
      )}
    </>
  )
}
