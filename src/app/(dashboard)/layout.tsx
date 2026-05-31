import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import OnboardingModal from '@/components/onboarding/OnboardingModal'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  const onboardingCompleted = user.user_metadata?.onboarding_completed === true

  return (
    <div className="flex h-screen bg-background">
      <Sidebar user={user} profile={profile} />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
      {!onboardingCompleted && <OnboardingModal />}
    </div>
  )
}
