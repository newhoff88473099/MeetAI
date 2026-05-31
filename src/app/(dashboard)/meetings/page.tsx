import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  getSubscription,
  getPlan,
  getMeetingsThisMonth,
  PLAN_LIMITS,
} from '@/lib/billing'
import PlanUsage from '@/components/billing/PlanUsage'
import UpgradeBanner from '@/components/billing/UpgradeBanner'
import MeetingsList from '@/components/meetings/MeetingsList'

export default async function MeetingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: meetings }, subscription] = await Promise.all([
    supabase
      .from('meetings')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false }),
    getSubscription(supabase, user!.id),
  ])

  const plan = getPlan(subscription)
  const limits = PLAN_LIMITS[plan]
  const usedThisMonth = await getMeetingsThisMonth(supabase, user!.id)
  const isAtLimit = typeof limits.meetings_per_month === 'number' && usedThisMonth >= limits.meetings_per_month

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Reuniões</h1>
          <p className="text-muted-foreground mt-1">
            {meetings?.length ?? 0} reunião(ões) no total
          </p>
        </div>
        {!isAtLimit ? (
          <Link href="/meetings/upload">
            <Button>+ Nova reunião</Button>
          </Link>
        ) : (
          <Link href="/settings/billing">
            <Button variant="outline">🔒 Fazer upgrade</Button>
          </Link>
        )}
      </div>

      {/* Usage meter for free plan */}
      {plan === 'free' && typeof limits.meetings_per_month === 'number' && (
        <div className="mb-6">
          <PlanUsage
            used={usedThisMonth}
            limit={limits.meetings_per_month}
            label="Reuniões usadas este mês (plano Free)"
            showUpgrade
          />
        </div>
      )}

      {/* Upgrade banner when at limit */}
      {isAtLimit && (
        <UpgradeBanner
          description={`Você atingiu o limite de ${limits.meetings_per_month} reuniões/mês do plano Free. Faça upgrade para continuar.`}
          ctaLabel="Ver planos"
          ctaHref="/settings/billing"
          className="mb-6"
        />
      )}

      {!meetings?.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-4xl mb-4">🎙️</p>
            <h3 className="font-semibold text-lg">Nenhuma reunião ainda</h3>
            <p className="text-muted-foreground mt-2 mb-6">
              Faça o upload de um arquivo .mp3 para começar.
            </p>
            <Link href="/meetings/upload">
              <Button>Upload de reunião</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <MeetingsList meetings={meetings} />
      )}
    </div>
  )
}
