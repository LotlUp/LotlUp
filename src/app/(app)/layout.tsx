import { Suspense } from 'react'
import { LearnerShell } from '@/components/Learner'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <Suspense><LearnerShell>{children}</LearnerShell></Suspense>
}
