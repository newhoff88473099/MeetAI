import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { ThemeProvider } from 'next-themes'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://meetai.com.br'

export const metadata: Metadata = {
  title: {
    default: 'MeetAI — Reuniões inteligentes',
    template: '%s | MeetAI',
  },
  description: 'Transcreva, resuma e extraia action items das suas reuniões com IA. Integra com HubSpot e Slack.',
  keywords: ['transcrição de reuniões', 'IA para reuniões', 'resumo automático', 'action items', 'meeting AI'],
  authors: [{ name: 'MeetAI' }],
  metadataBase: new URL(APP_URL),
  openGraph: {
    title: 'MeetAI — Reuniões inteligentes',
    description: 'Transcreva, resuma e extraia action items das suas reuniões com IA.',
    url: APP_URL,
    siteName: 'MeetAI',
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MeetAI — Reuniões inteligentes',
    description: 'Transcreva, resuma e extraia action items das suas reuniões com IA.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
