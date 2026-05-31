'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

const STEPS = [
  {
    icon: '🎙️',
    title: 'Bem-vindo ao MeetAI!',
    body: 'Transforme suas reuniões em insights acionáveis com IA. Transcrição automática, resumos executivos e action items — tudo em minutos.',
  },
  {
    icon: '⬆️',
    title: 'Faça o upload de uma reunião',
    body: 'Grave sua reunião em .mp3 e faça upload pelo botão "Nova reunião". O MeetAI transcreve com Whisper e analisa com Claude automaticamente.',
  },
  {
    icon: '🔗',
    title: 'Conecte suas ferramentas',
    body: 'Sincronize resultados com o HubSpot CRM e receba notificações no Slack — tudo configurável em Configurações > Integrações.',
  },
]

export default function OnboardingModal() {
  const [open, setOpen] = useState(true)
  const [step, setStep] = useState(0)
  const router = useRouter()
  const supabase = createClient()

  async function handleFinish() {
    await supabase.auth.updateUser({ data: { onboarding_completed: true } })
    setOpen(false)
    router.push('/meetings/upload')
  }

  function handleNext() {
    if (step < STEPS.length - 1) {
      setStep(step + 1)
    } else {
      handleFinish()
    }
  }

  const current = STEPS[step]
  const isLast = step === STEPS.length - 1

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleFinish() }}>
      <DialogContent className="max-w-md text-center">
        <div className="flex flex-col items-center gap-4 py-4">
          <span className="text-5xl">{current.icon}</span>
          <h2 className="text-xl font-bold">{current.title}</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">{current.body}</p>

          {/* Step dots */}
          <div className="flex gap-1.5 mt-2">
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === step ? 'w-6 bg-primary' : 'w-1.5 bg-muted'
                }`}
              />
            ))}
          </div>

          <Button className="mt-2 w-full" onClick={handleNext}>
            {isLast ? 'Fazer meu primeiro upload' : 'Próximo'}
          </Button>
          {!isLast && (
            <button
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              onClick={handleFinish}
            >
              Pular introdução
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
