import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { bookings, services, users, availabilityRules, availabilityOverrides } from '@/db/schema';
import { eq, and, gte, lte, ne } from 'drizzle-orm';
import { format, parse, addMinutes, startOfDay, endOfDay, isWithinInterval } from 'date-fns';
import { fromZonedTime, formatInTimeZone } from 'date-fns-tz';
import { createCheckoutSession } from '@/lib/stripe';
import { generateManageToken } from '@/lib/utils';
import { bookingSchema } from '@/lib/validations';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const validation = bookingSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error.issues[0]?.message ?? validation.error.message }, { status: 400 });
    }

    const { serviceId, clientName, clientEmail, clientPhone, intakeNotes, startTimeUtc } = validation.data;

    // Get service with coach info
    const service = await db.query.services.findFirst({
      where: eq(services.id, serviceId),
      with: {
        coach: {
          with: {
            coachProfile: true,
          },
        },
      },
    });

    if (!service) {
      return NextResponse.json({ error: 'Service not found' }, { status: 404 });
    }

    const coach = service.coach;
    if (!coach) {
      return NextResponse.json({ error: 'Coach not found' }, { status: 404 });
    }

    const coachTimezone = coach.timezone;
    const startTime = new Date(startTimeUtc);
    const endTime = addMinutes(startTime, service.durationMins);
    const dateStr = format(startTime, 'yyyy-MM-dd');
    const dayOfWeek = startTime.getDay();

    // Verify slot is still available
    // Check for override
    const override = await db.query.availabilityOverrides.findFirst({
      where: and(
        eq(availabilityOverrides.coachId, coach.id),
        eq(availabilityOverrides.date, dateStr)
      ),
    });

    if (override?.isUnavailable) {
      return NextResponse.json({ error: 'Selected time is no longer available' }, { status: 409 });
    }

    // Get recurring rules for this day
    let rules = await db.query.availabilityRules.findMany({
      where: and(
        eq(availabilityRules.coachId, coach.id),
        eq(availabilityRules.dayOfWeek, dayOfWeek)
      ),
    });

    if (override && !override.isUnavailable && override.startTime && override.endTime) {
      rules = [{
        id: '',
        coachId: coach.id,
        dayOfWeek,
        startTime: override.startTime,
        endTime: override.endTime,
        createdAt: new Date(),
        updatedAt: new Date(),
      }];
    }

    if (rules.length === 0) {
      return NextResponse.json({ error: 'Selected time is no longer available' }, { status: 409 });
    }

    // Check if the requested time falls within any rule
    const slotStartTime = formatInTimeZone(startTime, coachTimezone, 'HH:mm');
    const slotEndTime = formatInTimeZone(endTime, coachTimezone, 'HH:mm');
    
    const isWithinRule = rules.some(rule => 
      slotStartTime >= rule.startTime && slotEndTime <= rule.endTime
    );

    if (!isWithinRule) {
      return NextResponse.json({ error: 'Selected time is outside coach availability' }, { status: 409 });
    }

    // Check for conflicting bookings
    const dayStart = startOfDay(fromZonedTime(parse(dateStr, 'yyyy-MM-dd', new Date()), coachTimezone));
    const dayEnd = endOfDay(fromZonedTime(parse(dateStr, 'yyyy-MM-dd', new Date()), coachTimezone));

    const existingBookings = await db.query.bookings.findMany({
      where: and(
        eq(bookings.coachId, coach.id),
        ne(bookings.status, 'CANCELLED'),
        gte(bookings.startTimeUtc, dayStart),
        lte(bookings.startTimeUtc, dayEnd)
      ),
    });

    const bufferMins = service.bufferMins;
    const hasConflict = existingBookings.some(booking => {
      const bookingStart = booking.startTimeUtc;
      const bookingEnd = booking.endTimeUtc;
      const bufferedStart = addMinutes(bookingStart, -bufferMins);
      const bufferedEnd = addMinutes(bookingEnd, bufferMins);
      
      return isWithinInterval(startTime, { start: bufferedStart, end: bufferedEnd }) ||
             isWithinInterval(endTime, { start: bufferedStart, end: bufferedEnd }) ||
             (startTime <= bufferedStart && endTime >= bufferedEnd);
    });

    if (hasConflict) {
      return NextResponse.json({ error: 'Selected time is no longer available' }, { status: 409 });
    }

    // Create booking
    const manageToken = generateManageToken();
    
    const newBooking = await db.insert(bookings).values({
      serviceId,
      coachId: coach.id,
      clientName,
      clientEmail,
      clientPhone,
      intakeNotes,
      startTimeUtc: startTime,
      endTimeUtc: endTime,
      status: service.priceCents > 0 ? 'PENDING' : 'CONFIRMED',
      manageToken,
    }).returning();

    const booking = newBooking[0];

    if (service.priceCents > 0) {
      // Create Stripe Checkout session
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const checkoutSession = await createCheckoutSession({
        serviceId,
        bookingId: booking.id,
        clientEmail,
        clientName,
        priceCents: service.priceCents,
        currency: service.currency,
        successUrl: `${appUrl}/booking/success?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${appUrl}/book/${coach.coachProfile?.slug}/${serviceId}`,
        coachStripeAccountId: coach.stripeAccountId || undefined,
      });

      // Update booking with Stripe session ID
      await db.update(bookings)
        .set({ stripeSessionId: checkoutSession.id })
        .where(eq(bookings.id, booking.id));

      return NextResponse.json({ 
        bookingId: booking.id, 
        checkoutUrl: checkoutSession.url 
      });
    } else {
      // Free session - send confirmation email
      // TODO: Send confirmation email
      return NextResponse.json({ bookingId: booking.id });
    }
  } catch (error) {
    console.error('Booking creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}