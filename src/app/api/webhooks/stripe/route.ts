import { stripe } from '@/lib/stripe'
import { createServiceClient } from '@/lib/supabase/server'
import { sendTrialEndingEmail } from '@/lib/email'
import { NextResponse } from 'next/server'
import type Stripe from 'stripe'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyStripeSubscription = any

function getPeriodEnd(sub: AnyStripeSubscription): string | null {
  const ts = sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end
  return ts ? new Date(ts * 1000).toISOString() : null
}

export async function POST(request: Request) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature.' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return NextResponse.json({ error: 'Invalid signature.' }, { status: 400 })
  }

  const supabase = await createServiceClient()

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session
      const userId = session.metadata?.user_id
      if (!userId || !session.subscription) break

      const sub: AnyStripeSubscription = await stripe.subscriptions.retrieve(
        session.subscription as string
      )
      const priceId = sub.items?.data?.[0]?.price?.id

      const plan =
        priceId === process.env.STRIPE_PRO_PRICE_ID
          ? 'pro'
          : priceId === process.env.STRIPE_BUSINESS_PRICE_ID
          ? 'business'
          : 'free'

      await supabase
        .from('subscriptions')
        .update({
          stripe_subscription_id: sub.id,
          plan,
          status: sub.status as 'active' | 'canceled' | 'past_due' | 'trialing',
          current_period_end: getPeriodEnd(sub),
          cancel_at_period_end: sub.cancel_at_period_end ?? false,
        })
        .eq('user_id', userId)
      break
    }

    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub: AnyStripeSubscription = event.data.object
      const customerId = sub.customer as string

      const { data: subscription } = await supabase
        .from('subscriptions')
        .select('user_id')
        .eq('stripe_customer_id', customerId)
        .single()

      if (!subscription) break

      const priceId = sub.items?.data?.[0]?.price?.id
      const plan =
        event.type === 'customer.subscription.deleted'
          ? 'free'
          : priceId === process.env.STRIPE_PRO_PRICE_ID
          ? 'pro'
          : priceId === process.env.STRIPE_BUSINESS_PRICE_ID
          ? 'business'
          : 'free'

      await supabase
        .from('subscriptions')
        .update({
          plan,
          status:
            event.type === 'customer.subscription.deleted'
              ? 'canceled'
              : (sub.status as 'active' | 'canceled' | 'past_due' | 'trialing'),
          current_period_end: getPeriodEnd(sub),
          cancel_at_period_end: sub.cancel_at_period_end ?? false,
        })
        .eq('user_id', subscription.user_id)
      break
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice
      const customerId = invoice.customer as string

      await supabase
        .from('subscriptions')
        .update({ status: 'past_due' })
        .eq('stripe_customer_id', customerId)
      break
    }

    // Trial ending in 3 days
    case 'customer.subscription.trial_will_end': {
      const sub: AnyStripeSubscription = event.data.object
      const customerId = sub.customer as string

      const { data: subscription } = await supabase
        .from('subscriptions')
        .select('user_id')
        .eq('stripe_customer_id', customerId)
        .single()

      if (subscription) {
        const { data: authUser } = await supabase.auth.admin.getUserById(subscription.user_id)
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', subscription.user_id)
          .single()

        if (authUser?.user?.email) {
          sendTrialEndingEmail(authUser.user.email, profile?.full_name ?? '', 3)
            .catch(console.error)
        }
      }
      break
    }
  }

  return NextResponse.json({ received: true })
}
