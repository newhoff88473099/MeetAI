import Anthropic from '@anthropic-ai/sdk'
import type { SummaryPayload, ActionItemPayload } from '@/types'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `Você é um assistente especializado em análise de reuniões profissionais.

Você receberá a transcrição completa de uma reunião em português ou inglês.

Sua tarefa é:
1. Gerar um resumo executivo claro e conciso
2. Identificar todas as decisões tomadas
3. Extrair todos os itens de ação mencionados, com responsável e prazo quando identificáveis

Regras importantes:
- Seja objetivo e direto; evite redundâncias
- Use o mesmo idioma da transcrição (PT-BR ou EN)
- Identifique os speakers pelo nome quando mencionado, ou como "Speaker 1", "Speaker 2"
- Para action items, infira o responsável pelo contexto ("vou fazer X" → responsável = quem falou)
- Infira prazos quando mencionados explicitamente ("até sexta", "semana que vem", etc.)
- Classifique prioridade como high/medium/low com base no tom e urgência da conversa

Use as ferramentas (tools) disponíveis para estruturar a resposta em JSON.
Não inclua texto fora das chamadas de ferramentas.`

const summaryTool: Anthropic.Tool = {
  name: 'create_meeting_summary',
  description: 'Cria o resumo estruturado da reunião',
  input_schema: {
    type: 'object' as const,
    properties: {
      overview: {
        type: 'string',
        description: 'Resumo executivo da reunião em 3–5 frases',
      },
      key_decisions: {
        type: 'array',
        items: { type: 'string' },
        description: 'Lista de decisões tomadas durante a reunião',
      },
      topics: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            summary: { type: 'string' },
          },
        },
        description: 'Principais tópicos discutidos com breve descrição',
      },
      next_steps: {
        type: 'string',
        description: 'Próximos passos gerais da reunião',
      },
      sentiment: {
        type: 'string',
        enum: ['positive', 'neutral', 'negative'],
        description: 'Tom geral da reunião',
      },
    },
    required: ['overview', 'key_decisions', 'topics', 'sentiment'],
  },
}

const actionItemsTool: Anthropic.Tool = {
  name: 'extract_action_items',
  description: 'Extrai todos os itens de ação identificados na reunião',
  input_schema: {
    type: 'object' as const,
    properties: {
      action_items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            description: { type: 'string' },
            assignee: { type: 'string', description: 'Nome do responsável ou null' },
            due_date: { type: 'string', description: 'Data no formato YYYY-MM-DD ou null' },
            priority: { type: 'string', enum: ['low', 'medium', 'high'] },
          },
          required: ['description', 'priority'],
        },
      },
    },
    required: ['action_items'],
  },
}

export interface AnalysisResult {
  summary: SummaryPayload
  actionItems: ActionItemPayload[]
}

export async function analyzeMeeting(transcriptionText: string): Promise<AnalysisResult> {
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    tools: [summaryTool, actionItemsTool],
    tool_choice: { type: 'any' },
    messages: [{ role: 'user', content: transcriptionText }],
  })

  let summary: SummaryPayload | null = null
  let actionItems: ActionItemPayload[] = []

  for (const block of response.content) {
    if (block.type !== 'tool_use') continue

    if (block.name === 'create_meeting_summary') {
      summary = block.input as SummaryPayload
    } else if (block.name === 'extract_action_items') {
      const input = block.input as { action_items: ActionItemPayload[] }
      actionItems = input.action_items ?? []
    }
  }

  if (!summary) {
    throw new Error('Claude não retornou resumo da reunião.')
  }

  return { summary, actionItems }
}
