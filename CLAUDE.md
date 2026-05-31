@AGENTS.md

# MeetAI — Contexto para Claude Code

## O que é este projeto
SaaS de análise de reuniões. Usuário faz upload de .mp3, o sistema transcreve,
gera resumo e action items com IA, e sincroniza com HubSpot/Slack.

## Stack principal
- Next.js 14 App Router + TypeScript
- Supabase (banco, auth, storage, realtime)
- Claude API (resumo + action items via tool use) — modelo: claude-sonnet-4-20250514
- OpenAI Whisper (transcrição) — modelo: whisper-1
- Stripe (billing) — planos Free / Pro ($16) / Business ($29)
- Tailwind + shadcn/ui

## Estrutura de rotas
- `(auth)/login` e `(auth)/signup` — páginas públicas de autenticação
- `(auth)/callback/route.ts` — OAuth callback do Supabase
- `(dashboard)/*` — rotas protegidas; requerem usuário autenticado
- `api/meetings/upload` — POST: valida plano, faz upload para Storage, cria job
- `api/billing/*` — checkout e portal do cliente via Stripe
- `api/webhooks/stripe` — webhook Stripe (não requer auth)

## Convenções IMPORTANTES
- Sempre use `lib/supabase/server.ts` em Server Components e API Routes
- Sempre use `lib/supabase/client.ts` em Client Components (`'use client'`)
- Use `createServiceClient()` apenas quando precisar de acesso privilegiado (service role)
- Tratamento de erros: nunca engula silenciosamente; sempre logue no console (Sentry quando configurado)
- Tipos do banco: `types/database.ts` (gerado manualmente; rodar `supabase gen types typescript` para atualizar)
- Sempre valide `user` no início de cada API Route — retorne 401 se não autenticado
- Feature gates: verifique plano antes de operações limitadas

## Padrões de código
- Server Components por padrão; use `"use client"` apenas quando necessário
- API Routes retornam `{ data, error }` sempre
- Mutations sempre via API Routes, nunca direto do cliente para o banco
- `NEXT_PUBLIC_` apenas para chaves públicas (Supabase anon key, Stripe public key)

## Fluxo de processamento
1. Upload do .mp3 → `api/meetings/upload`
2. Arquivo salvo em Supabase Storage (`audio-files/{userId}/{meetingId}.mp3`)
3. Job inserido na tabela `jobs` com status `queued`
4. Supabase Edge Function `process-meeting` processa o job (Fase 2)
5. Whisper API transcreve → Claude API resume → tabelas atualizadas
6. Realtime notifica o frontend

## Fase atual: MVP — Fase 1 concluída
- Autenticação (Google OAuth + email/senha) configurada
- Schema completo em `supabase/migrations/001_initial_schema.sql`
- Sem bot de gravação (upload manual de .mp3 apenas)
- Sem RAG / chat sobre reunião (pós-MVP)
- Sem Salesforce (pós-MVP)
- Foco em HubSpot + Slack como integrações prioritárias

