'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { AuthCard } from '@/components/AuthCard'
import { Button } from '@/components/ui'
import { clearInvite, codePattern, pendingInvite, saveInvite, type Invite } from '@/lib/classInvite'
import { supabase } from '@/lib/supabase'

export default function InvitePage() {
  const router = useRouter()
  const [invite, setInvite] = useState<Invite | null>()
  useEffect(() => {
    const hash = location.hash.slice(1).toUpperCase()
    let saved = pendingInvite()
    if (hash) {
      history.replaceState(history.state, '', location.pathname)
      if (!codePattern.test(hash)) {
        clearInvite()
        saved = null
      } else if (saved?.code !== hash) {
        saved = { code: hash, expires: Date.now() + 30 * 60_000 }
        saveInvite(saved)
      }
    }
    supabase()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) router.replace('/classes/join')
        else setInvite(saved)
      })
  }, [router])
  useEffect(() => {
    if (!invite) return
    const timer = setTimeout(
      () => {
        clearInvite()
        setInvite(null)
      },
      Math.max(0, invite.expires - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [invite])
  function answer(age: boolean) {
    const saved = pendingInvite()
    if (!saved) return setInvite(null)
    const updated = { ...saved, age }
    saveInvite(updated)
    setInvite(updated)
  }
  if (invite === undefined) return null
  return (
    <AuthCard title="Class invitation">
      {!invite ? (
        <p>This invite is invalid or has expired. Open your teacher’s link again.</p>
      ) : invite.age === false ? (
        <p role="status">You must be 13 or older to register for a class.</p>
      ) : invite.age ? (
        <>
          <Link className="underline" href="/login?next=/classes/join">
            Sign in to continue
          </Link>
          <Link className="underline" href="/onboarding">
            Create an account
          </Link>
        </>
      ) : (
        <>
          <p>Are you 13 or older?</p>
          <Button onClick={() => answer(true)}>Yes, I am 13 or older</Button>
          <Button variant="secondary" onClick={() => answer(false)}>
            No, I am under 13
          </Button>
        </>
      )}
      <Link href="/" className="underline" onClick={clearInvite}>
        Cancel
      </Link>
    </AuthCard>
  )
}
