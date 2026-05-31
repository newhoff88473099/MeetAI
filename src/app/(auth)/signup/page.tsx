import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SignupForm from './SignupForm'
import ThemeToggle from '@/components/ThemeToggle'

export default async function SignupPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) redirect('/meetings')

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle variant="icon" />
      </div>
      <div className="w-full max-w-sm px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight">MeetAI</h1>
          <p className="text-muted-foreground mt-2">Crie sua conta gratuita</p>
        </div>
        <SignupForm />
      </div>
    </div>
  )
}
