import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-12-18.acacia',
  typescript: true,
});

export async function createCheckoutSession(params: {
  serviceId: string;
  bookingId: string;
  clientEmail: string;
  clientName: string;
  priceCents: number;
  currency: string;
  successUrl: string;
  cancelUrl: string;
  coachStripeAccountId?: string;
}): Promise<Stripe.Checkout.Session> {
  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: params.currency.toLowerCase(),
          product_data: {
            name: `Fitness Session Booking`,
            metadata: {
              serviceId: params.serviceId,
              bookingId: params.bookingId,
            },
          },
          unit_amount: params.priceCents,
        },
        quantity: 1,
      },
    ],
    mode: 'payment',
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    customer_email: params.clientEmail,
    metadata: {
      bookingId: params.bookingId,
      serviceId: params.serviceId,
      clientEmail: params.clientEmail,
      clientName: params.clientName,
    },
    payment_intent_data: {
      metadata: {
        bookingId: params.bookingId,
        serviceId: params.serviceId,
      },
    },
  };

  // If coach has connected Stripe account, use destination charges
  if (params.coachStripeAccountId) {
    sessionParams.payment_intent_data!.application_fee_amount = Math.round(params.priceCents * 0.1); // 10% platform fee
    sessionParams.payment_intent_data!.transfer_data = {
      destination: params.coachStripeAccountId,
    };
  }

  const session = await stripe.checkout.sessions.create(sessionParams);
  return session;
}

export async function createConnectedAccount(email: string): Promise<Stripe.Account> {
  const account = await stripe.accounts.create({
    type: 'express',
    email,
    capabilities: {
      card_payments: { requested: true },
      transfers: { requested: true },
    },
    business_type: 'individual',
  });
  return account;
}

export async function createAccountLink(accountId: string, refreshUrl: string, returnUrl: string): Promise<Stripe.AccountLink> {
  const accountLink = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: refreshUrl,
    return_url: returnUrl,
    type: 'account_onboarding',
  });
  return accountLink;
}

export async function getAccountStatus(accountId: string): Promise<Stripe.Account> {
  const account = await stripe.accounts.retrieve(accountId);
  return account;
}

export function constructWebhookEvent(payload: string | Buffer, signature: string): Stripe.Event {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;
  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
}