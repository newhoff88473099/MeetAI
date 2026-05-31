'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { Moon, Sun, Monitor } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ThemeToggleProps {
  /** 'icon' = botão circular compacto | 'full' = row com label (para sidebar) */
  variant?: 'icon' | 'full'
  className?: string
}

const themes = [
  { value: 'light', label: 'Claro', Icon: Sun },
  { value: 'dark', label: 'Escuro', Icon: Moon },
  { value: 'system', label: 'Sistema', Icon: Monitor },
] as const

export default function ThemeToggle({ variant = 'icon', className }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // Avoid hydration mismatch: only render after mount
  useEffect(() => setMounted(true), [])
  if (!mounted) {
    return (
      <div className={cn(variant === 'full' ? 'h-9' : 'h-8 w-8', className)} />
    )
  }

  // ── Compact icon button (cycles through themes) ────────────────────────────
  if (variant === 'icon') {
    const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light'
    const current = themes.find((t) => t.value === theme) ?? themes[2]
    const { Icon } = current

    return (
      <button
        onClick={() => setTheme(next)}
        title={`Tema: ${current.label} (clique para alternar)`}
        className={cn(
          'h-8 w-8 rounded-md flex items-center justify-center transition-colors',
          'text-muted-foreground hover:text-foreground hover:bg-muted',
          className
        )}
        aria-label="Alternar tema"
      >
        <Icon className="h-4 w-4" />
      </button>
    )
  }

  // ── Full row with 3 segmented options (for sidebar) ────────────────────────
  return (
    <div className={cn('space-y-1.5', className)}>
      <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wide">
        Aparência
      </p>
      <div className="flex gap-1 px-3">
        {themes.map(({ value, label, Icon }) => (
          <button
            key={value}
            onClick={() => setTheme(value)}
            title={label}
            aria-label={label}
            className={cn(
              'flex-1 flex flex-col items-center gap-1 py-2 rounded-md text-xs font-medium transition-colors',
              theme === value
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
