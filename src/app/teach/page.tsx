'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { Axolotl } from '@/components/Axolotl'
import { Alert, Button, Card, LoadError, Screen, linkButton } from '@/components/ui'
import { ANIMALS, className, gradeName, nickname, plural } from '@/lib/names'
import { requireUser, rpc, signOut } from '@/lib/supabase'

type Student = { learner: string; adj: number; animal: number; color: string; level: number; unit: number; last_active: string | null; xp_week: number; mastered: number }
type Class = { id: string; grade: number; name: number; code: string; students: Student[] }
const select = 'min-h-12 w-full rounded-xl border-2 border-border bg-surface px-3 text-text'

export default function Teach() {
  const router = useRouter()
  const [classes, setClasses] = useState<Class[]>()
  const [grade, setGrade] = useState(3)
  const [name, setName] = useState(0)
  const [error, setError] = useState('')
  const load = useCallback(() => requireUser().then(() => rpc<Class[]>('list_classes')).then(setClasses, (e) => {
    if (/teachers only/.test(e.message)) router.replace('/profiles')
    else setError(e.message)
  }), [router])
  useEffect(() => { void load() }, [load])

  async function act(fn: string, args: Record<string, unknown>) {
    setError('')
    try { await rpc(fn, args) } catch (e) { setError((e as Error).message) }
    await load()
  }
  if (!classes) return <Screen>{error ? <LoadError title="Couldn’t load your classes" message={error} onRetry={() => { setError(''); void load() }} /> : <p role="status">Loading…</p>}</Screen>
  return (
    <Screen wide className="space-y-4">
      <h1 className="text-2xl font-bold">My classes</h1>
      <p>Give parents (or students 13 and older) the class code. Students appear under nicknames only.</p>
      {error && <Alert title={error} />}
      {classes.map((c) => (
        <Card key={c.id} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{className(c.name, c.grade)}</h2>
            <p>Code <b className="text-xl tracking-widest">{c.code}</b></p>
          </div>
          {c.students.length === 0 ? <p className="text-text-muted">No students yet.</p> : (
            <div className="relative overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm [&_td:not(:last-child)]:pr-4 [&_th:not(:last-child)]:pr-4">
                <thead><tr className="border-b-2 border-border"><th className="py-2">Student</th><th>Working on</th><th>XP this week</th><th>Mastered</th><th>Last active</th><th><span className="sr-only">Remove</span></th></tr></thead>
                <tbody>
                  {c.students.map((s) => (
                    <tr key={s.learner} className="border-b border-border">
                      <td className="py-2"><span className="flex items-center gap-2"><Axolotl size={32} color={s.color} still label="" />{nickname(s.adj, s.animal)}</span></td>
                      <td>{gradeName(s.level)}, unit {s.unit}</td><td>{s.xp_week}</td><td>{s.mastered}</td><td>{s.last_active ?? 'Not yet'}</td>
                      <td><button className="font-semibold underline" onClick={() => { if (confirm('Remove this student from the class?')) void act('manage_class', { p_class: c.id, p_action: 'remove', p_learner: s.learner }) }}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex flex-wrap gap-4">
            <button className="font-semibold underline" onClick={() => void act('manage_class', { p_class: c.id, p_action: 'new_code' })}>New code</button>
            <button className="font-semibold underline" onClick={() => { if (confirm('Delete this class?')) void act('manage_class', { p_class: c.id, p_action: 'delete' }) }}>Delete class</button>
          </div>
        </Card>
      ))}
      <Card>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void act('create_class', { p_grade: grade, p_name: name }) }}>
          <h2 className="text-lg font-bold">New class</h2>
          <label className="block"><span className="font-semibold">Grade</span>
            <select value={grade} onChange={(e) => setGrade(Number(e.target.value))} className={select}>{Array.from({ length: 13 }, (_, g) => <option key={g} value={g}>{gradeName(g)}</option>)}</select></label>
          <label className="block"><span className="font-semibold">Class animal</span>
            <select value={name} onChange={(e) => setName(Number(e.target.value))} className={select}>{ANIMALS.map((a, i) => <option key={a} value={i}>{plural(a)}</option>)}</select></label>
          <Button type="submit" className="w-full">Create class</Button>
        </form>
      </Card>
      <Link href="/grownups" className={`${linkButton} border-2 border-border bg-surface`}>Account and data</Link>
      <Button variant="secondary" className="w-full" onClick={signOut}>Sign out</Button>
    </Screen>
  )
}
