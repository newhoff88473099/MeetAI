import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'
import { getSubscription, getPlan } from '@/lib/billing'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })

  const { price_id } = await request.json()
  if (!price_id) return NextResponse.json({ error: 'price_id obrigatório.' }, { status: 400 })

  const subscription = await getSubscription(supabase, user.id)
  const currentPlan = getPlan(subscription)

  // Cannot checkout if already on a paid plan — use portal instead
  if (currentPlan !== 'free' && subscription?.stripe_subscription_id) {
    return NextResponse.json(
      { error: 'Use o portal para alterar seu plano atual.' },
      { status: 400 }
    )
  }

  let customerId = subscription?.stripe_customer_id

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: { user_id: user.id },
    })
    customerId = customer.id
    await supabase
      .from('subscriptions')
      .update({ stripe_customer_id: customerId })
      .eq('user_id', user.id)
  }

  // Check if user has ever had a trial (avoid giving trial twice)
  const hasHadTrial = subscription?.status === 'trialing' || !!subscription?.stripe_subscription_id

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: price_id, quantity: 1 }],
    subscription_data: hasHadTrial
      ? {}
      : { trial_period_days: 14 }, // 14-day trial for first-time subscribers
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing?success=upgraded`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing?canceled=1`,
    allow_promotion_codes: true,
    metadata: { user_id: user.id },
  })

  return NextResponse.json({ data: { url: session.url } })
}
