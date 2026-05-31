import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import {
  getSubscription,
  getPlan,
  getMeetingsThisMonth,
  PLAN_LIMITS,
} from '@/lib/billing'
import UploadZone from '@/components/meetings/UploadZone'
import UpgradeBanner from '@/components/billing/UpgradeBanner'
import { Card, CardContent } from '@/components/ui/card'

export default async function UploadPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const subscription = await getSubscription(supabase, user!.id)
  const plan = getPlan(subscription)
  const limits = PLAN_LIMITS[plan]
  const usedThisMonth = await getMeetingsThisMonth(supabase, user!.id)
  const isAtLimit =
    typeof limits.meetings_per_month === 'number' && usedThisMonth >= limits.meetings_per_month

  // Hard redirect if at limit (prevents UI confusion)
  if (isAtLimit) {
    // Don't redirect — show upgrade banner instead
  }

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="text-2xl font-bold mb-2">Nova reunião</h1>
      <p className="text-muted-foreground mb-6">
        Faça upload de um arquivo de áudio para transcrição e análise automática com IA.
      </p>

      {isAtLimit ? (
        <UpgradeBanner
          title="Limite de reuniões atingido"
          description={`Você usou ${usedThisMonth}/${limits.meetings_per_month} reuniões do plano Free este mês. Faça upgrade para enviar reuniões ilimitadas.`}
          ctaLabel="Fazer upgrade para Pro"
          ctaHref="/settings/billing"
          variant="error"
        />
      ) : (
        <>
          {/* Plan limits info */}
          <Card className="mb-6 bg-muted/40">
            <CardContent className="py-3">
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
                <span>
                  📋 Plano <strong className="text-foreground">{limits.label}</strong>
                </span>
                {typeof limits.meetings_per_month === 'number' && (
                  <span>
                    🗓️ <strong className="text-foreground">{usedThisMonth}/{limits.meetings_per_month}</strong> reuniões este mês
                  </span>
                )}
                <span>
                  ⏱️ Duração máxima: <strong className="text-foreground">{limits.max_duration_minutes} min</strong>
                </span>
                <span>
                  💾 Arquivo máx: <strong className="text-foreground">{limits.max_file_mb} MB</strong>
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Near-limit warning */}
          {typeof limits.meetings_per_month === 'number' &&
            usedThisMonth >= limits.meetings_per_month * 0.8 && (
              <UpgradeBanner
                title="Quase no limite"
                description={`Você usou ${usedThisMonth} de ${limits.meetings_per_month} reuniões este mês. Faça upgrade para não ser interrompido.`}
                variant="warning"
                dismissible
                className="mb-6"
              />
            )}

          <UploadZone />
        </>
      )}
    </div>
  )
}
