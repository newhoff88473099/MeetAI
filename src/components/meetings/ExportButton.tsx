'use client'

import { Button } from '@/components/ui/button'

export default function ExportButton({ title }: { title: string }) {
  function handlePrint() {
    const prev = document.title
    document.title = `MeetAI — ${title}`
    window.print()
    document.title = prev
  }

  return (
    <Button variant="outline" size="sm" onClick={handlePrint}>
      Exportar PDF
    </Button>
  )
}
