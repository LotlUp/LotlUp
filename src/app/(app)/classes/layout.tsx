import { ClassPilot } from '@/components/ClassPilot'
import { Screen } from '@/components/ui'
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ClassPilot page>
      <Screen wide className="space-y-5">
        {children}
      </Screen>
    </ClassPilot>
  )
}
