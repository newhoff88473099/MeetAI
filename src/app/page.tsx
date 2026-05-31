import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PLAN_LIMITS } from '@/lib/billing'
import ThemeToggle from '@/components/ThemeToggle'

const features = [
  {
    icon: '🎙️',
    title: 'Upload de .mp3',
    description: 'Faça upload de qualquer gravação de reunião. Suportamos MP3, WAV, M4A e mais.',
  },
  {
    icon: '📝',
    title: 'Transcrição automática',
    description: 'Whisper AI transcreve com identificação de speakers e timestamps clicáveis.',
  },
  {
    icon: '🤖',
    title: 'Resumo com IA',
    description: 'Claude AI gera resumo executivo, decisões-chave e tópicos discutidos em segundos.',
  },
  {
    icon: '⚡',
    title: 'Action items extraídos',
    description: 'Responsável, prazo e prioridade identificados automaticamente na transcrição.',
  },
  {
    icon: '🟠',
    title: 'HubSpot automático',
    description: 'Notas criadas no CRM e associadas aos contatos relevantes sem intervenção manual.',
  },
  {
    icon: '💬',
    title: 'Notificação no Slack',
    description: 'O resumo chega no canal configurado assim que o processamento terminar.',
  },
]

const testimonials = [
  {
    quote: 'Economizei 30 min por dia que gastava fazendo anotações. O HubSpot já vem preenchido.',
    name: 'Rafael S.',
    role: 'SDR — Startup B2B',
  },
  {
    quote: 'As atas agora chegam no Slack antes de eu fechar a chamada. Nunca mais perdi um action item.',
    name: 'Camila M.',
    role: 'Gerente de Projetos',
  },
  {
    quote: 'Base de conhecimento de reuniões que qualquer novo membro do time consegue consultar.',
    name: 'Bruno L.',
    role: 'Founder — Early-stage',
  },
]

const planData = [
  {
    key: 'free' as const,
    features: ['5 reuniões/mês', 'Até 30 min por reunião', 'Transcrição + resumo', 'Action items'],
    cta: 'Começar grátis',
    highlight: false,
  },
  {
    key: 'pro' as const,
    features: ['Reuniões ilimitadas', 'Até 3h por reunião', 'HubSpot + Slack', '90 dias de storage', '14 dias de trial'],
    cta: 'Assinar Pro',
    highlight: true,
  },
  {
    key: 'business' as const,
    features: ['Tudo do Pro', 'Até 10 membros', '1 ano de storage', 'Analytics', 'Suporte dedicado'],
    cta: 'Assinar Business',
    highlight: false,
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="border-b sticky top-0 z-50 bg-background/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <span className="text-xl font-bold tracking-tight">MeetAI</span>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Funcionalidades</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Preços</a>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle variant="icon" />
            <Link href="/login">
              <Button variant="ghost" size="sm">Entrar</Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">Criar conta grátis</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <Badge variant="secondary" className="text-sm px-4 py-1.5">
            🚀 Lançamento MVP · Grátis para começar
          </Badge>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight leading-tight">
            Suas reuniões viram{' '}
            <span className="text-primary">ação</span>{' '}
            em segundos
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            MeetAI transcreve seu .mp3, gera resumo executivo e extrai action items com IA —
            e sincroniza tudo com seu HubSpot e Slack automaticamente.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
            <Link href="/signup">
              <Button size="lg" className="h-12 px-8 text-base">
                Começar grátis — sem cartão
              </Button>
            </Link>
            <Link href="#pricing">
              <Button size="lg" variant="outline" className="h-12 px-8 text-base">
                Ver planos
              </Button>
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            5 reuniões grátis por mês · Sem instalação · PT-BR nativo
          </p>
        </div>
      </section>

      {/* Social proof numbers */}
      <section className="border-y bg-muted/30 py-12 px-6">
        <div className="max-w-4xl mx-auto grid grid-cols-3 gap-8 text-center">
          {[
            { n: '< 2min', label: 'Para processar 1h de reunião' },
            { n: '30min', label: 'Economizados por dia por usuário' },
            { n: '100%', label: 'Suporte a PT-BR nativo' },
          ].map((s) => (
            <div key={s.label}>
              <p className="text-3xl font-bold text-primary">{s.n}</p>
              <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold">Tudo que você precisa, nada que você não</h2>
            <p className="text-muted-foreground mt-3 text-lg">
              Pipeline completo de áudio → insights em um único produto.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <Card key={f.title} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="text-3xl mb-3">{f.icon}</div>
                  <h3 className="font-semibold mb-2">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-6 bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">O que nossos usuários dizem</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <Card key={t.name}>
                <CardContent className="pt-6 space-y-4">
                  <p className="text-sm leading-relaxed italic">&ldquo;{t.quote}&rdquo;</p>
                  <div>
                    <p className="font-semibold text-sm">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold">Preço simples e transparente</h2>
            <p className="text-muted-foreground mt-3">Comece grátis. Escale quando precisar. Cancele quando quiser.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 items-start">
            {planData.map(({ key, features: feats, cta, highlight }) => {
              const limits = PLAN_LIMITS[key]
              return (
                <Card
                  key={key}
                  className={highlight ? 'border-primary shadow-lg ring-1 ring-primary' : ''}
                >
                  {highlight && (
                    <div className="bg-primary text-primary-foreground text-center py-1 text-xs font-semibold rounded-t-lg -mt-px">
                      MAIS POPULAR
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle className="text-lg">{limits.label}</CardTitle>
                    <div>
                      <span className="text-4xl font-bold">
                        {limits.price_brl === 0 ? 'R$0' : `R$${limits.price_brl}`}
                      </span>
                      {limits.price_brl > 0 && (
                        <span className="text-muted-foreground text-sm">/mês</span>
                      )}
                    </div>
                    {highlight && (
                      <p className="text-xs text-green-600 dark:text-green-400 font-medium">
                        ✓ 14 dias grátis para experimentar
                      </p>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <ul className="space-y-2">
                      {feats.map((f) => (
                        <li key={f} className="flex items-start gap-2 text-sm">
                          <span className="text-green-600 dark:text-green-400 mt-0.5 shrink-0">✓</span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href={key === 'free' ? '/signup' : '/signup'} className="block">
                      <Button
                        className="w-full"
                        variant={highlight ? 'default' : 'outline'}
                      >
                        {cta}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <p className="text-center text-sm text-muted-foreground mt-8">
            Todos os planos incluem: transcrição PT-BR nativa · suporte HTTPS · dados criptografados
          </p>
        </div>
      </section>

      {/* CTA final */}
      <section className="py-24 px-6 bg-primary text-primary-foreground">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <h2 className="text-3xl font-bold">Pronto para parar de perder tempo em atas?</h2>
          <p className="text-primary-foreground/80 text-lg">
            Comece agora com 5 reuniões grátis. Sem cartão de crédito necessário.
          </p>
          <Link href="/signup">
            <Button size="lg" variant="secondary" className="h-12 px-10 text-base font-semibold">
              Criar conta gratuita →
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">MeetAI</span>
          <div className="flex gap-6">
            <Link href="/login" className="hover:text-foreground">Entrar</Link>
            <Link href="/signup" className="hover:text-foreground">Cadastrar</Link>
            <Link href="#pricing" className="hover:text-foreground">Preços</Link>
          </div>
          <span>© {new Date().getFullYear()} MeetAI. Todos os direitos reservados.</span>
        </div>
      </footer>
    </div>
  )
}
