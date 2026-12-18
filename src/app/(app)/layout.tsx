import { Suspense } from 'react'
import { LearnerShell } from '@/components/Learner'

// These screens show a signed-in child's own data, so there is nothing to prerender ahead of the request.
export const instant = false

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <Suspense><LearnerShell>{children}</LearnerShell></Suspense>
}
