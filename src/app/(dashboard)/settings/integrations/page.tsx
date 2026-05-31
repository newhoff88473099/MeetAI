import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import IntegrationCard from './IntegrationCard'

export default async function IntegrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const sp = await searchParams

  const { data: integrations } = await supabase
    .from('integrations')
    .select('*')
    .eq('user_id', user!.id)

  const hubspot = integrations?.find((i) => i.provider === 'hubspot')
  const slack = integrations?.find((i) => i.provider === 'slack')

  const messages: Record<string, { label: string; type: 'success' | 'error' }> = {
    hubspot: { label: 'HubSpot conectado com sucesso!', type: 'success' },
    slack: { label: 'Slack conectado com sucesso!', type: 'success' },
    hubspot_denied: { label: 'Autorização HubSpot cancelada.', type: 'error' },
    slack_denied: { label: 'Autorização Slack cancelada.', type: 'error' },
    hubspot_token: { label: 'Falha ao obter token do HubSpot. Tente novamente.', type: 'error' },
    slack_token: { label: 'Falha ao obter token do Slack. Tente novamente.', type: 'error' },
    hubspot_state: { label: 'Sessão inválida. Tente conectar novamente.', type: 'error' },
    slack_state: { label: 'Sessão inválida. Tente conectar novamente.', type: 'error' },
  }

  const flashKey = sp.success ?? sp.error
  const flash = flashKey ? messages[flashKey] : null

  return (
    <div className="p-8 max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Integrações</h1>

      {flash && (
        <Card className={flash.type === 'success' ? 'border-green-500 bg-green-50 dark:bg-green-950' : 'border-destructive/50 bg-destructive/5'}>
          <CardContent className="py-3 text-sm flex items-center gap-2">
            <span>{flash.type === 'success' ? '✅' : '❌'}</span>
            <span>{flash.label}</span>
          </CardContent>
        </Card>
      )}

      {/* HubSpot */}
      <IntegrationCard
        name="HubSpot CRM"
        icon="🟠"
        description="Cria notas automaticamente no CRM com o resumo e action items de cada reunião processada."
        features={['Cria nota após cada reunião', 'Associa a contatos por email', 'Atualiza deals automaticamente']}
        isConnected={!!hubspot?.is_active}
        connectedInfo={
          hubspot?.is_active
            ? `Portal ID: ${(hubspot.config as { portal_id?: number })?.portal_id ?? '—'}`
            : undefined
        }
        connectHref="/api/integrations/hubspot/connect"
        disconnectEndpoint="/api/integrations/hubspot/disconnect"
        requiresPlan="pro"
      />

      {/* Slack */}
      <IntegrationCard
        name="Slack"
        icon="💬"
        description="Envia um resumo da reunião para o canal escolhido assim que o processamento terminar."
        features={['Mensagem Block Kit formatada', 'Action items com prioridade', 'Botão para ver reunião completa']}
        isConnected={!!slack?.is_active}
        connectedInfo={
          slack?.is_active
            ? `Canal: #${(slack.config as { channel_name?: string })?.channel_name ?? '—'}`
            : undefined
        }
        connectHref="/api/integrations/slack/connect"
        disconnectEndpoint="/api/integrations/slack/disconnect"
        requiresPlan="pro"
      />

      {/* Info card */}
      <Card className="bg-muted/40">
        <CardContent className="py-4">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium">💡 Dica:</span> As integrações são executadas automaticamente após cada reunião processada. Você também pode configurar um webhook manual no painel de cada integração para disparo sob demanda.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
