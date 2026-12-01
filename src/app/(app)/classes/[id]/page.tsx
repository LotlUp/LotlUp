'use client'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { action, panel, field, useClassAction } from '@/components/ClassPilot'
import { Button } from '@/components/ui'
import { rpc } from '@/lib/supabase'
import type { Summary } from '../page'

type Member = { roster_id: string; alias: string; joined_at: string }
type ClassDetails = Summary & { code?: string; roster?: Member[]; membership?: Member }
export default function ClassPage() {
  const { id } = useParams<{ id: string }>()
  return <Details key={id} id={id} />
}
function Details({ id }: { id: string }) {
  const router = useRouter()
  const [c, setClass] = useState<ClassDetails>()
  const { busy, message, perform, setMessage } = useClassAction()
  useEffect(() => {
    rpc<ClassDetails>('get_class', { p_class_id: id })
      .then(setClass)
      .catch((e) => setMessage(e.message))
  }, [id, setMessage])
  function change(fn: string, args = {}, exit = false) {
    return perform(async () => {
      await rpc(fn, { p_class_id: id, ...args })
      if (exit) router.replace('/classes')
      else setClass(await rpc('get_class', { p_class_id: id }))
    })
  }
  function copy(value: string) {
    perform(async () => {
      await navigator.clipboard.writeText(value)
      setMessage('Copied.')
    })
  }
  const share = c?.code ? location.origin + '/invite#' + c.code : ''
  return (
    <>
      <Link className={action} href="/classes">
        ← My classes
      </Link>
      {message && <p role="status">{message}</p>}
      {c && (
        <>
          <header>
            <h1 className="break-words text-3xl font-bold">{c.title}</h1>
            <p className="text-text-muted">
              {c.archived_at ? 'Archived' : 'Active'} · {c.timezone}
            </p>
          </header>
          {c.role === 'owner' ? (
            <>
              {c.code && (
                <section className={panel}>
                  <h2 className="font-bold">Invite students</h2>
                  <p className="font-mono text-3xl tracking-widest">{c.code}</p>
                  <p className="break-all text-sm text-text-muted">{share}</p>
                  <div className="flex flex-wrap gap-3">
                    <Button variant="secondary" onClick={() => copy(c.code!)}>
                      Copy code
                    </Button>
                    <Button variant="secondary" onClick={() => copy(share)}>
                      Copy join link
                    </Button>
                    <button
                      className={action}
                      disabled={busy}
                      onClick={() => {
                        if (confirm('Replace the code and invalidate the current join link?'))
                          change('rotate_class_code')
                      }}
                    >
                      Rotate code
                    </button>
                  </div>
                </section>
              )}
              <section className={panel}>
                <h2 className="text-xl font-bold">
                  Roster <small className="text-sm font-normal">{c.roster?.length} enrolled · 40 max</small>
                </h2>
                {!c.roster?.length && <p>No students yet.</p>}
                <ul className="divide-y divide-border">
                  {c.roster?.map((m) => (
                    <li key={m.roster_id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div>
                        <strong>{m.alias}</strong>
                        <p className="text-sm text-text-muted">
                          Joined {new Date(m.joined_at).toLocaleDateString(undefined, { timeZone: c.timezone })}
                        </p>
                      </div>
                      <button
                        className={action}
                        aria-label={'Remove ' + m.alias}
                        disabled={busy}
                        onClick={() => {
                          if (confirm('Remove ' + m.alias + ' from this class?'))
                            change('remove_class_student', { p_roster_id: m.roster_id })
                        }}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
              <section className={panel}>
                <h2 className="font-bold">Class settings</h2>
                {!c.archived_at && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      change('rename_class', { p_title: new FormData(e.currentTarget).get('title') })
                    }}
                  >
                    <label>
                      Class name
                      <input className={field} name="title" defaultValue={c.title} required maxLength={100} />
                    </label>
                    <button className={action} disabled={busy}>
                      Save name
                    </button>
                  </form>
                )}
                <div className="flex flex-wrap gap-4">
                  {!c.archived_at && (
                    <button
                      className={action}
                      disabled={busy}
                      onClick={() => {
                        if (confirm('Archive this class and close its invite?')) change('archive_class')
                      }}
                    >
                      Archive class
                    </button>
                  )}
                  <button
                    className={action}
                    disabled={busy}
                    onClick={() => {
                      if (confirm('Permanently delete ' + c.title + ' and its roster?'))
                        change('delete_class', { p_confirm: true }, true)
                    }}
                  >
                    Delete class
                  </button>
                </div>
              </section>
            </>
          ) : (
            <section className={panel}>
              <p>
                Your nickname: <strong>{c.membership?.alias}</strong>
              </p>
              <Button
                disabled={busy}
                variant="secondary"
                onClick={() => {
                  if (confirm('Leave this class and remove your enrollment?')) change('leave_class', {}, true)
                }}
              >
                Leave class
              </Button>
            </section>
          )}
        </>
      )}
    </>
  )
}
