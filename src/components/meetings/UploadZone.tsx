'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const MAX_SIZE_MB = 500
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024
const ALLOWED_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/m4a', 'audio/ogg', 'audio/webm']

export default function UploadZone() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  function validateFile(f: File): string | null {
    if (!ALLOWED_TYPES.includes(f.type) && !f.name.match(/\.(mp3|wav|m4a|ogg|webm)$/i)) {
      return 'Formato inválido. Use MP3, WAV, M4A, OGG ou WebM.'
    }
    if (f.size > MAX_SIZE_BYTES) {
      return `Arquivo muito grande. Máximo ${MAX_SIZE_MB} MB.`
    }
    return null
  }

  function handleFileChange(f: File) {
    const err = validateFile(f)
    if (err) {
      setError(err)
      return
    }
    setError(null)
    setFile(f)
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''))
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) handleFileChange(f)
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFileChange(f)
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!file) return

    setUploading(true)
    setProgress(10)
    setError(null)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('title', title || file.name)

    try {
      setProgress(30)
      const res = await fetch('/api/meetings/upload', {
        method: 'POST',
        body: formData,
      })

      const json = await res.json()
      setProgress(100)

      if (!res.ok) {
        setError(json.error ?? 'Erro ao fazer upload.')
        setUploading(false)
        return
      }

      router.push(`/meetings/${json.data.meeting_id}`)
    } catch {
      setError('Erro de conexão. Tente novamente.')
      setUploading(false)
    }
  }

  return (
    <form onSubmit={handleUpload} className="space-y-6">
      <div
        className={cn(
          'border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors',
          dragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50',
          file ? 'bg-muted/30' : ''
        )}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".mp3,.wav,.m4a,.ogg,.webm,audio/*"
          className="hidden"
          onChange={onInputChange}
        />
        {file ? (
          <div>
            <p className="text-2xl mb-2">🎵</p>
            <p className="font-medium">{file.name}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {(file.size / 1024 / 1024).toFixed(1)} MB
            </p>
          </div>
        ) : (
          <div>
            <p className="text-4xl mb-4">📂</p>
            <p className="font-medium">Arraste um arquivo de áudio ou clique para selecionar</p>
            <p className="text-sm text-muted-foreground mt-2">
              MP3, WAV, M4A, OGG, WebM — até {MAX_SIZE_MB} MB
            </p>
          </div>
        )}
      </div>

      {file && (
        <div className="space-y-1.5">
          <Label htmlFor="title">Título da reunião</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Reunião de alinhamento de produto"
          />
        </div>
      )}

      {error && (
        <Card className="border-destructive">
          <CardContent className="py-3 text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      {uploading && (
        <div className="space-y-2">
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-sm text-muted-foreground text-center">Enviando...</p>
        </div>
      )}

      <Button type="submit" className="w-full" disabled={!file || uploading}>
        {uploading ? 'Enviando...' : 'Fazer upload e transcrever'}
      </Button>
    </form>
  )
}
