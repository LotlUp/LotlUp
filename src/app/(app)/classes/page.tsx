'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { action, panel, field, useClassAction } from '@/components/ClassPilot'
import { Button } from '@/components/ui'
import { rpc } from '@/lib/supabase'

export type Summary = {
  id: string
  title: string
  timezone: string
  archived_at: string | null
  role: 'owner' | 'student'
}
export default function Classes() {
  const router = useRouter()
  const [rows, setRows] = useState<Summary[]>([])
  const [teacher, setTeacher] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [more, setMore] = useState(false)
  const { busy, message, setMessage, perform } = useClassAction()
  useEffect(() => {
    Promise.all([rpc<boolean>('get_teacher_mode'), rpc<Summary[]>('list_classes')])
      .then(([mode, list]) => {
        setTeacher(mode)
        setRows(list)
        setMore(list.length === 50)
        setLoaded(true)
      })
      .catch((e) => setMessage(e.message))
  }, [setMessage])
  return (
    <>
      <h1 className="text-3xl font-bold">My classes</h1>
      <section className={panel}>
        {!loaded ? (
          <p>Loading…</p>
        ) : rows.length === 0 ? (
          <p>You haven’t joined or created a class yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between py-2">
                <Link className={action} href={'/classes/' + c.id}>
                  {c.title}
                </Link>
                <span className="text-sm text-text-muted">
                  {c.archived_at ? 'Archived · ' : ''}
                  {c.role === 'owner' ? 'Teaching' : 'Enrolled'}
                </span>
              </li>
            ))}
          </ul>
        )}
        {more && (
          <Button
            disabled={busy}
            onClick={() =>
              perform(async () => {
                const next = await rpc<Summary[]>('list_classes', { p_after: rows.at(-1)?.id })
                setRows([...rows, ...next])
                setMore(next.length === 50)
              })
            }
          >
            Load more
          </Button>
        )}
        <Link href="/classes/join" className={action}>
          Join a class
        </Link>
      </section>
      {teacher && (
        <form
          className={panel}
          onSubmit={(e) => {
            e.preventDefault()
            const title = new FormData(e.currentTarget).get('title')
            perform(async () => router.push('/classes/' + (await rpc<string>('create_class', { p_title: title }))))
          }}
        >
          <h2 className="text-xl font-bold">Create a class</h2>
          <label className="block">
            Class name
            <input required maxLength={100} name="title" className={field} />
          </label>
          <p>40 max per class</p>
          <Button disabled={busy}>Create class</Button>
        </form>
      )}
      {message && <p role="alert">{message}</p>}
    </>
  )
}
