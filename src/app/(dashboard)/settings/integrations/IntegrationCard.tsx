'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

interface IntegrationCardProps {
  name: string
  icon: string
  description: string
  features: string[]
  isConnected: boolean
  connectedInfo?: string
  connectHref: string
  disconnectEndpoint: string
  requiresPlan?: 'pro' | 'business'
}

export default function IntegrationCard({
  name,
  icon,
  description,
  features,
  isConnected,
  connectedInfo,
  connectHref,
  disconnectEndpoint,
}: IntegrationCardProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleDisconnect() {
    setLoading(true)
    await fetch(disconnectEndpoint, { method: 'POST' })
    router.refresh()
    setLoading(false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <span className="text-xl">{icon}</span>
            {name}
          </span>
          {isConnected ? (
            <Badge className="bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30">
              ✓ Conectado
            </Badge>
          ) : (
            <Badge variant="outline">Desconectado</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{description}</p>

        <ul className="space-y-1">
          {features.map((f) => (
            <li key={f} className="text-sm flex items-center gap-2 text-muted-foreground">
              <span className="text-primary">→</span> {f}
            </li>
          ))}
        </ul>

        {isConnected ? (
          <div className="flex items-center justify-between pt-1">
            {connectedInfo && (
              <span className="text-xs text-muted-foreground">{connectedInfo}</span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleDisconnect}
              disabled={loading}
              className="ml-auto"
            >
              {loading ? 'Desconectando...' : 'Desconectar'}
            </Button>
          </div>
        ) : (
          <Link href={connectHref}>
            <Button size="sm">Conectar {name}</Button>
          </Link>
        )}
      </CardContent>
    </Card>
  )
}
