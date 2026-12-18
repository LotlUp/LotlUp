'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AccountChoice } from '@/components/AccountChoice'
import { AuthCard } from '@/components/AuthCard'
import { savePending } from '@/lib/learner'

export default function Start() {
  const router = useRouter()
  return (
    <AuthCard title="Let’s get started" links={<p>Already have an account? <Link href="/login" className="font-semibold underline">Sign in</Link></p>}>
      <AccountChoice onChoose={(p) => { savePending(p); router.push('/signup') }} />
    </AuthCard>
  )
}
