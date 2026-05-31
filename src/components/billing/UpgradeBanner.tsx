'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface UpgradeBannerProps {
  title?: string
  description: string
  /** If provided, shows a custom CTA link instead of /settings/billing */
  ctaHref?: string
  ctaLabel?: string
  variant?: 'warning' | 'info' | 'error'
  dismissible?: boolean
  className?: string
}

export default function UpgradeBanner({
  title = 'Limite do plano atingido',
  description,
  ctaHref = '/settings/billing',
  ctaLabel = 'Ver planos',
  variant = 'warning',
  dismissible = false,
  className,
}: UpgradeBannerProps) {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null

  const styles = {
    warning: 'border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200',
    info: 'border-blue-400/50 bg-blue-50 dark:bg-blue-950/30 text-blue-900 dark:text-blue-200',
    error: 'border-destructive/50 bg-destructive/5 text-destructive',
  }

  const icons = { warning: '⚠️', info: '💡', error: '❌' }

  return (
    <div className={cn('rounded-lg border p-4', styles[variant], className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-3 min-w-0">
          <span className="text-lg shrink-0">{icons[variant]}</span>
          <div className="min-w-0">
            <p className="font-semibold text-sm">{title}</p>
            <p className="text-sm opacity-90 mt-0.5">{description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href={ctaHref}>
            <Button size="sm" variant={variant === 'error' ? 'default' : 'default'}>
              {ctaLabel}
            </Button>
          </Link>
          {dismissible && (
            <button
              onClick={() => setDismissed(true)}
              className="opacity-60 hover:opacity-100 text-lg leading-none"
              aria-label="Fechar"
            >
              ×
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
