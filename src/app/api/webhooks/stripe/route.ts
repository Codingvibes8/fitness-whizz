import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { db } from '@/db';
import { bookings, services, users } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { stripe, constructWebhookEvent } from '@/lib/stripe';
import { sendBookingConfirmationEmail } from '@/lib/email';
import { formatInTimeZone } from 'date-fns-tz';

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const headersList = await headers();
    const signature = headersList.get('stripe-signature');

    if (!signature) {
      return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
    }

    let event;
    try {
      event = constructWebhookEvent(body, signature);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 });
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const bookingId = session.metadata?.bookingId;
        
        if (!bookingId) {
          console.error('No bookingId in session metadata');
          break;
        }

        // Get booking with service and coach details
        const booking = await db.query.bookings.findFirst({
          where: eq(bookings.id, bookingId),
          with: {
            service: {
              with: {
                coach: true,
              },
            },
          },
        });

        if (!booking) {
          console.error('Booking not found:', bookingId);
          break;
        }

        // Update booking status
        await db.update(bookings)
          .set({ 
            status: 'CONFIRMED',
            stripeSessionId: session.id,
          })
          .where(eq(bookings.id, bookingId));

        // Send confirmation email
        try {
          const coach = booking.service.coach;
          await sendBookingConfirmationEmail({
            clientName: booking.clientName,
            clientEmail: booking.clientEmail,
            coachName: coach.name || 'Your Coach',
            serviceTitle: booking.service.title,
            startTimeUtc: booking.startTimeUtc,
            endTimeUtc: booking.endTimeUtc,
            coachTimezone: coach.timezone,
            locationType: booking.service.locationType,
            address: booking.service.address || undefined,
            videoLink: booking.service.videoLink || undefined,
            manageToken: booking.manageToken,
            appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
          });
        } catch (emailError) {
          console.error('Failed to send confirmation email:', emailError);
        }
        break;
      }

      case 'checkout.session.expired': {
        const session = event.data.object;
        const bookingId = session.metadata?.bookingId;
        
        if (bookingId) {
          // Release the pending slot
          await db.update(bookings)
            .set({ status: 'CANCELLED' })
            .where(and(eq(bookings.id, bookingId), eq(bookings.status, 'PENDING')));
        }
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object;
        const bookingId = paymentIntent.metadata?.bookingId;
        
        if (bookingId) {
          await db.update(bookings)
            .set({ status: 'CANCELLED' })
            .where(and(eq(bookings.id, bookingId), eq(bookings.status, 'PENDING')));
        }
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}