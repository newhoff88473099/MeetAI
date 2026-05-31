import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getSubscription, getPlan, getMeetingsThisMonth, PLAN_LIMITS } from '@/lib/billing'

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'outline',
  processing: 'secondary',
  completed: 'default',
  failed: 'destructive',
}
const statusLabel: Record<string, string> = {
  pending: 'Aguardando',
  processing: 'Processando',
  completed: 'Concluído',
  failed: 'Falhou',
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: allMeetings }, subscription] = await Promise.all([
    supabase.from('meetings').select('id, title, status, created_at').eq('user_id', user!.id).order('created_at', { ascending: false }),
    getSubscription(supabase, user!.id),
  ])

  const plan = getPlan(subscription)
  const limits = PLAN_LIMITS[plan]
  const usedThisMonth = await getMeetingsThisMonth(supabase, user!.id)

  const totalMeetings = allMeetings?.length ?? 0
  const completedMeetings = allMeetings?.filter(m => m.status === 'completed').length ?? 0
  const recentMeetings = allMeetings?.slice(0, 5) ?? []

  // Count pending action items across user's meetings
  const meetingIds = allMeetings?.map(m => m.id) ?? []
  let pendingActionItems = 0
  if (meetingIds.length > 0) {
    const { count } = await supabase
      .from('action_items')
      .select('id', { count: 'exact', head: true })
      .in('meeting_id', meetingIds)
      .eq('status', 'open')
    pendingActionItems = count ?? 0
  }

  const planLabel = plan === 'free' ? 'Free' : plan === 'pro' ? 'Pro' : 'Business'
  const meetingLimitLabel = typeof limits.meetings_per_month === 'number'
    ? `${usedThisMonth} / ${limits.meetings_per_month} este mês`
    : 'Ilimitado'

  return (
    <div className="p-8 max-w-5xl space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Visão geral das suas reuniões</p>
        </div>
        <Link href="/meetings/upload">
          <Button>+ Nova reunião</Button>
        </Link>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-3xl font-bold">{totalMeetings}</p>
            <p className="text-sm text-muted-foreground mt-1">Reuniões no total</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-3xl font-bold">{completedMeetings}</p>
            <p className="text-sm text-muted-foreground mt-1">Processadas com IA</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-3xl font-bold">{pendingActionItems}</p>
            <p className="text-sm text-muted-foreground mt-1">Action items pendentes</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xl font-bold">{meetingLimitLabel}</p>
            <p className="text-sm text-muted-foreground mt-1">
              Plano <span className="font-semibold">{planLabel}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent meetings */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Reuniões recentes</h2>
          <Link href="/meetings" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Ver todas →
          </Link>
        </div>

        {recentMeetings.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <p className="text-4xl mb-4">🎙️</p>
              <h3 className="font-semibold">Nenhuma reunião ainda</h3>
              <p className="text-muted-foreground text-sm mt-2 mb-6">
                Faça o upload de um arquivo .mp3 para começar.
              </p>
              <Link href="/meetings/upload">
                <Button>Upload de reunião</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {recentMeetings.map((meeting) => (
              <Link key={meeting.id} href={`/meetings/${meeting.id}`}>
                <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{meeting.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(meeting.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit', month: 'short', year: 'numeric',
                        })}
                      </p>
                    </div>
                    <Badge variant={statusVariant[meeting.status]}>
                      {statusLabel[meeting.status]}
                    </Badge>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Ações rápidas</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link href="/meetings/upload">
            <Card className="hover:bg-muted/50 transition-colors cursor-pointer h-full">
              <CardContent className="pt-6 pb-5">
                <p className="text-2xl mb-2">🎙️</p>
                <p className="font-medium">Nova reunião</p>
                <p className="text-sm text-muted-foreground mt-1">Upload de .mp3 para transcrição e resumo</p>
              </CardContent>
            </Card>
          </Link>
          <Link href="/settings/integrations">
            <Card className="hover:bg-muted/50 transition-colors cursor-pointer h-full">
              <CardContent className="pt-6 pb-5">
                <p className="text-2xl mb-2">🔗</p>
                <p className="font-medium">Conectar ferramentas</p>
                <p className="text-sm text-muted-foreground mt-1">Sincronize com HubSpot e Slack</p>
              </CardContent>
            </Card>
          </Link>
          <Link href="/settings/billing">
            <Card className="hover:bg-muted/50 transition-colors cursor-pointer h-full">
              <CardContent className="pt-6 pb-5">
                <p className="text-2xl mb-2">💳</p>
                <p className="font-medium">Gerenciar plano</p>
                <p className="text-sm text-muted-foreground mt-1">Upgrade para desbloquear mais reuniões</p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  )
}
