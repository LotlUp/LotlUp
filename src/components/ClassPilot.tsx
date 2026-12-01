'use client'
import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { rpc } from '@/lib/supabase'
import { Button } from './ui'
import { brand } from '@/config/brand'

export const panel = 'space-y-4 rounded-2xl border-2 border-border bg-surface p-5'
export const field = 'mt-1 block min-h-12 w-full rounded-xl border-2 border-border bg-surface px-3'
export const action = 'inline-flex min-h-11 items-center font-semibold underline underline-offset-4'
export function ClassPilot({ children, page = false }: { children: ReactNode; page?: boolean }) {
  const [allowed, setAllowed] = useState(false)
  const router = useRouter()
  useEffect(() => {
    let active = true
    rpc<boolean>('get_class_pilot_status')
      .catch(() => false)
      .then((ok) => {
        if (!active) return
        setAllowed(ok)
        if (!ok && page) router.replace('/settings')
      })
    return () => {
      active = false
    }
  }, [page, router])
  return allowed ? children : null
}
export function useClassAction() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function perform(work: () => Promise<void>) {
    setBusy(true)
    setMessage('')
    try {
      await work()
    } catch (e) {
      setMessage((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return { busy, message, setMessage, perform }
}
export function TeacherSettings() {
  const [mode, setMode] = useState<boolean | null>(null)
  const { busy, perform, message, setMessage } = useClassAction()
  useEffect(() => {
    rpc<boolean>('get_teacher_mode')
      .then(setMode)
      .catch((e) => setMessage(e.message))
  }, [setMessage])
  return (
    <section className={panel}>
      <h2 className="font-bold">Teacher mode</h2>
      <p className="text-sm text-text-muted">
        By enabling Teacher mode, you identify yourself as a teacher. {brand.appName} does not verify school
        affiliation. You can manage the classes you create.
      </p>
      <Button
        role="switch"
        aria-label="Teacher mode"
        aria-checked={mode === true}
        disabled={busy || mode === null}
        onClick={() =>
          perform(async () => setMode(await rpc('set_teacher_mode', { p_enabled: !mode, p_self_attested: !mode })))
        }
      >
        Teacher mode {mode ? 'on' : 'off'}
      </Button>
      <div className="flex flex-wrap gap-x-6">
        <Link className={action} href="/classes">
          My classes
        </Link>
        <Link className={action} href="/classes/join">
          Join a class
        </Link>
      </div>
      {message && <p role="alert">{message}</p>}
    </section>
  )
}
