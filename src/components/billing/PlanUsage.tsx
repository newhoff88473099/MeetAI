import { cn } from '@/lib/utils'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

interface PlanUsageProps {
  used: number
  limit: number
  label: string
  showUpgrade?: boolean
  className?: string
}

export default function PlanUsage({
  used,
  limit,
  label,
  showUpgrade = false,
  className,
}: PlanUsageProps) {
  const pct = Math.min((used / limit) * 100, 100)
  const isNearLimit = pct >= 80
  const isAtLimit = pct >= 100

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className={cn('font-medium tabular-nums', isAtLimit && 'text-destructive', isNearLimit && !isAtLimit && 'text-amber-600 dark:text-amber-400')}>
          {used} / {limit}
        </span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all',
            isAtLimit ? 'bg-destructive' : isNearLimit ? 'bg-amber-500' : 'bg-primary'
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      {isAtLimit && showUpgrade && (
        <div className="flex items-center justify-between pt-1">
          <p className="text-xs text-destructive">Limite atingido</p>
          <Link href="/settings/billing">
            <Button size="xs" variant="default">Fazer upgrade</Button>
          </Link>
        </div>
      )}
      {isNearLimit && !isAtLimit && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Você usou {Math.round(pct)}% do limite mensal.
        </p>
      )}
    </div>
  )
}
