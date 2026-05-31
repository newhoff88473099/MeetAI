import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = process.env.EMAIL_FROM ?? 'MeetAI <noreply@meetai.com.br>'
const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://meetai.com.br'

export async function sendWelcomeEmail(to: string, name: string) {
  await resend.emails.send({
    from: FROM,
    to,
    subject: 'Bem-vindo ao MeetAI!',
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px 16px;color:#111">
        <h1 style="font-size:24px;font-weight:700;margin-bottom:8px">Olá, ${name || 'seja bem-vindo'}! 👋</h1>
        <p style="color:#555;margin-bottom:24px">
          Sua conta no MeetAI está pronta. Agora você pode fazer upload de reuniões em .mp3
          e receber transcrições, resumos e action items gerados com IA em minutos.
        </p>
        <a href="${BASE_URL}/meetings/upload"
           style="display:inline-block;background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
          Fazer meu primeiro upload
        </a>
        <p style="color:#888;font-size:12px;margin-top:40px">
          Você tem 14 dias de trial gratuito no plano Pro. Sem cartão obrigatório.
        </p>
      </div>
    `,
  })
}

export async function sendMeetingProcessedEmail(
  to: string,
  meetingTitle: string,
  meetingId: string,
  actionItemsCount: number
) {
  const meetingUrl = `${BASE_URL}/meetings/${meetingId}`
  await resend.emails.send({
    from: FROM,
    to,
    subject: `Reunião "${meetingTitle}" processada`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px 16px;color:#111">
        <h1 style="font-size:22px;font-weight:700;margin-bottom:8px">Sua reunião está pronta ✅</h1>
        <p style="color:#555;margin-bottom:8px">
          <strong>${meetingTitle}</strong> foi transcrita e analisada com sucesso.
        </p>
        ${actionItemsCount > 0 ? `
        <p style="color:#555;margin-bottom:24px">
          Identificamos <strong>${actionItemsCount} action item(s)</strong> para acompanhar.
        </p>
        ` : '<p style="color:#555;margin-bottom:24px">Acesse para ver o resumo executivo e a transcrição completa.</p>'}
        <a href="${meetingUrl}"
           style="display:inline-block;background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
          Ver reunião
        </a>
      </div>
    `,
  })
}

export async function sendTrialEndingEmail(to: string, name: string, daysLeft: number) {
  await resend.emails.send({
    from: FROM,
    to,
    subject: `Seu trial do MeetAI expira em ${daysLeft} dias`,
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px 16px;color:#111">
        <h1 style="font-size:22px;font-weight:700;margin-bottom:8px">Trial expirando em ${daysLeft} dias ⏳</h1>
        <p style="color:#555;margin-bottom:24px">
          Olá${name ? `, ${name}` : ''}! Seu período de trial gratuito do MeetAI Pro termina em
          <strong>${daysLeft} dia(s)</strong>. Faça upgrade para continuar transcrevendo suas reuniões sem interrupção.
        </p>
        <a href="${BASE_URL}/settings/billing"
           style="display:inline-block;background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
          Ver planos e preços
        </a>
      </div>
    `,
  })
}
