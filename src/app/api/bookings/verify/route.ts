import { connection, NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { db } from '@/db';
import { bookings } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  await connection();
  try {
    const searchParams = request.nextUrl.searchParams;
    const sessionId = searchParams.get('session_id');

    if (!sessionId) {
      return NextResponse.json({ error: 'Missing session_id' }, { status: 400 });
    }

    // Retrieve the checkout session from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === 'paid') {
      const bookingId = session.metadata?.bookingId;
      
      if (bookingId) {
        // Verify booking is confirmed
        const booking = await db.query.bookings.findFirst({
          where: eq(bookings.id, bookingId),
        });

        if (booking && booking.status === 'CONFIRMED') {
          return NextResponse.json({ success: true });
        }
      }
    }

    return NextResponse.json({ success: false, paymentStatus: session.payment_status });
  } catch (error) {
    console.error('Booking verification error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}