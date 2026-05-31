import OpenAI from 'openai'
import type { TranscriptSegment } from '@/types'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const MAX_WHISPER_BYTES = 25 * 1024 * 1024 // 25 MB

export interface TranscriptionResult {
  fullText: string
  segments: TranscriptSegment[]
  wordCount: number
}

export async function transcribeAudio(
  audioBuffer: Buffer,
  filename: string,
  language: string = 'pt'
): Promise<TranscriptionResult> {
  if (audioBuffer.byteLength <= MAX_WHISPER_BYTES) {
    return transcribeChunk(audioBuffer, filename, language)
  }

  // For files >25 MB, split into chunks
  return transcribeLargeAudio(audioBuffer, filename, language)
}

async function transcribeChunk(
  buffer: Buffer,
  filename: string,
  language: string
): Promise<TranscriptionResult> {
  const safeBuffer = Buffer.from(buffer)
  const file = new File([new Uint8Array(safeBuffer)], filename, { type: 'audio/mpeg' })

  const response = await openai.audio.transcriptions.create({
    file,
    model: 'whisper-1',
    language,
    response_format: 'verbose_json',
    timestamp_granularities: ['segment'],
  })

  const segments: TranscriptSegment[] = (response.segments ?? []).map((seg, i) => ({
    speaker: `Speaker ${(i % 2) + 1}`,
    start: seg.start,
    end: seg.end,
    text: seg.text.trim(),
  }))

  const fullText = response.text
  const wordCount = fullText.split(/\s+/).filter(Boolean).length

  return { fullText, segments, wordCount }
}

async function transcribeLargeAudio(
  buffer: Buffer,
  filename: string,
  language: string
): Promise<TranscriptionResult> {
  const chunkSize = MAX_WHISPER_BYTES - 1024 * 1024
  const chunks: Buffer[] = []

  for (let offset = 0; offset < buffer.byteLength; offset += chunkSize) {
    chunks.push(buffer.subarray(offset, offset + chunkSize))
  }

  const results = await Promise.all(
    chunks.map((chunk, i) =>
      transcribeChunk(chunk, `${filename}_chunk${i}.mp3`, language)
    )
  )

  const allSegments: TranscriptSegment[] = []
  let fullText = ''
  let timeOffset = 0

  for (const result of results) {
    fullText += (fullText ? ' ' : '') + result.fullText
    for (const seg of result.segments) {
      allSegments.push({
        ...seg,
        start: seg.start + timeOffset,
        end: seg.end + timeOffset,
      })
    }
    timeOffset += result.segments.at(-1)?.end ?? 0
  }

  return {
    fullText,
    segments: allSegments,
    wordCount: fullText.split(/\s+/).filter(Boolean).length,
  }
}
