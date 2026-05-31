'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { PLAN_LIMITS } from '@/lib/billing'
import type { Plan } from '@/types'

interface BillingActionsProps {
  plan: Plan
  hasSubscription: boolean
}

export default function BillingActions({ plan, hasSubscription }: BillingActionsProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCheckout(priceId: string) {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/billing/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price_id: priceId }),
      })
      const { data, error: err } = await res.json()
      if (err) { setError(err); return }
      if (data?.url) window.location.href = data.url
    } catch {
      setError('Erro de conexão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  async function handlePortal() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/billing/create-portal', { method: 'POST' })
      const { data } = await res.json()
      if (data?.url) window.location.href = data.url
    } catch {
      setError('Erro ao abrir portal.')
    } finally {
      setLoading(false)
    }
  }

  const proPriceId = process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID ?? ''
  const bizPriceId = process.env.NEXT_PUBLIC_STRIPE_BUSINESS_PRICE_ID ?? ''

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-destructive">{error}</p>}

      {hasSubscription ? (
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={handlePortal} disabled={loading}>
            {loading ? 'Abrindo...' : 'Gerenciar assinatura'}
          </Button>
          {plan === 'pro' && (
            <Button onClick={() => handleCheckout(bizPriceId)} disabled={loading}>
              Upgrade para Business
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <div className="space-y-1">
            <Button onClick={() => handleCheckout(proPriceId)} disabled={loading || plan === 'pro'}>
              {loading ? 'Redirecionando...' : plan === 'pro' ? 'Plano atual' : `Assinar Pro — R$${PLAN_LIMITS.pro.price_brl}/mês`}
            </Button>
            <p className="text-xs text-muted-foreground pl-0.5">✓ 14 dias grátis, cancele quando quiser</p>
          </div>
          <div className="space-y-1">
            <Button variant="outline" onClick={() => handleCheckout(bizPriceId)} disabled={loading || plan === 'business'}>
              {plan === 'business' ? 'Plano atual' : `Assinar Business — R$${PLAN_LIMITS.business.price_brl}/mês`}
            </Button>
            <p className="text-xs text-muted-foreground pl-0.5">✓ 14 dias grátis, até 10 membros</p>
          </div>
        </div>
      )}
    </div>
  )
}
