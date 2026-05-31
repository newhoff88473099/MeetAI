import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  getSubscription,
  getPlan,
  getMeetingsThisMonth,
  PLAN_LIMITS,
} from '@/lib/billing'
import BillingActions from './BillingActions'
import PlanUsage from '@/components/billing/PlanUsage'

const PLAN_FEATURES: Record<string, { label: string; free: string; pro: string; business: string }[]> = {
  rows: [
    { label: 'Reuniões/mês', free: '5', pro: 'Ilimitadas', business: 'Ilimitadas' },
    { label: 'Duração máxima', free: '30 min', pro: '3 horas', business: '3 horas' },
    { label: 'Storage de áudio', free: '7 dias', pro: '90 dias', business: '1 ano' },
    { label: 'HubSpot sync', free: '—', pro: '✓', business: '✓' },
    { label: 'Slack notify', free: '—', pro: '✓', business: '✓' },
    { label: 'Membros da equipe', free: '1', pro: '1', business: 'Até 10' },
    { label: 'Analytics', free: '—', pro: '—', business: '✓' },
    { label: 'Suporte', free: 'Comunidade', pro: 'Email prioritário', business: 'Dedicado' },
  ],
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; canceled?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const sp = await searchParams

  const subscription = await getSubscription(supabase, user!.id)
  const plan = getPlan(subscription)
  const limits = PLAN_LIMITS[plan]
  const usedThisMonth = await getMeetingsThisMonth(supabase, user!.id)

  const isTrialing = subscription?.status === 'trialing'
  const isCanceled = subscription?.cancel_at_period_end

  return (
    <div className="p-8 max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Plano & Billing</h1>
        <p className="text-muted-foreground mt-1">Gerencie seu plano e histórico de pagamentos.</p>
      </div>

      {/* Flash messages */}
      {sp.success === 'upgraded' && (
        <div className="rounded-lg border border-green-500/30 bg-green-50 dark:bg-green-950/30 p-4 text-sm text-green-700 dark:text-green-400">
          ✅ Plano atualizado com sucesso! Seja bem-vindo ao {plan === 'pro' ? 'Pro' : 'Business'}.
        </div>
      )}
      {sp.canceled && (
        <div className="rounded-lg border border-amber-400/30 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-700 dark:text-amber-400">
          ℹ️ Checkout cancelado. Seu plano atual não foi alterado.
        </div>
      )}

      {/* Current plan card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Plano atual</span>
            <div className="flex items-center gap-2">
              <Badge className="text-sm px-3 py-0.5">
                {limits.label}
              </Badge>
              {isTrialing && (
                <Badge variant="secondary">Trial</Badge>
              )}
              {isCanceled && (
                <Badge variant="outline" className="text-amber-600 border-amber-400">
                  Cancela em breve
                </Badge>
              )}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Subscription info */}
            <div className="space-y-2 text-sm">
              {subscription?.current_period_end && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {isCanceled ? 'Acesso até' : isTrialing ? 'Trial termina em' : 'Próxima cobrança'}
                  </span>
                  <span className="font-medium">
                    {new Date(subscription.current_period_end).toLocaleDateString('pt-BR', {
                      day: '2-digit', month: 'long', year: 'numeric'
                    })}
                  </span>
                </div>
              )}
              {subscription?.stripe_customer_id && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <span className="font-medium capitalize">{subscription.status}</span>
                </div>
              )}
            </div>

            {/* Usage meter (only for free plan) */}
            {plan === 'free' && typeof limits.meetings_per_month === 'number' && (
              <PlanUsage
                used={usedThisMonth}
                limit={limits.meetings_per_month}
                label="Reuniões este mês"
                showUpgrade
              />
            )}
          </div>

          <BillingActions plan={plan} hasSubscription={!!subscription?.stripe_subscription_id} />
        </CardContent>
      </Card>

      {/* Comparison table */}
      <Card>
        <CardHeader>
          <CardTitle>Comparação de planos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 pr-4 font-medium text-muted-foreground w-48">Recurso</th>
                  {(['free', 'pro', 'business'] as const).map((p) => (
                    <th key={p} className={`text-center py-3 px-4 font-semibold ${plan === p ? 'text-primary' : ''}`}>
                      <div>{PLAN_LIMITS[p].label}</div>
                      <div className="text-lg font-bold">
                        {PLAN_LIMITS[p].price_brl === 0 ? 'R$0' : `R$${PLAN_LIMITS[p].price_brl}/mês`}
                      </div>
                      {plan === p && (
                        <Badge className="mt-1 text-xs">Plano atual</Badge>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PLAN_FEATURES.rows.map((row) => (
                  <tr key={row.label} className="border-b last:border-0">
                    <td className="py-3 pr-4 text-muted-foreground">{row.label}</td>
                    {(['free', 'pro', 'business'] as const).map((p) => (
                      <td key={p} className={`text-center py-3 px-4 ${plan === p ? 'bg-primary/5 font-medium' : ''}`}>
                        <span className={row[p] === '—' ? 'text-muted-foreground' : row[p] === '✓' ? 'text-green-600 dark:text-green-400' : ''}>
                          {row[p]}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
