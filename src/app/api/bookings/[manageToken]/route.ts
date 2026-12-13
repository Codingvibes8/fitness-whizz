import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { bookings, services, users, availabilityRules, availabilityOverrides } from '@/db/schema';
import { eq, and, gte, lte, ne } from 'drizzle-orm';
import { format, parse, addMinutes, startOfDay, endOfDay, isWithinInterval } from 'date-fns';
import { fromZonedTime, formatInTimeZone } from 'date-fns-tz';
import { sendBookingCancellationEmail, sendBookingConfirmationEmail } from '@/lib/email';
import { bookingManagementSchema } from '@/lib/validations';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ manageToken: string }> }
) {
  try {
    const { manageToken } = await params;
    const body = await request.json();
    
    // Validate input
    const validation = bookingManagementSchema.safeParse({ ...body, manageToken });
    if (!validation.success) {
      return NextResponse.json({ error: validation.error.issues[0]?.message ?? validation.error.message }, { status: 400 });
    }

    const { action, newStartTimeUtc, cancellationReason } = validation.data;

    // Find booking by manage token
    const booking = await db.query.bookings.findFirst({
      where: eq(bookings.manageToken, manageToken),
      with: {
        service: {
          with: {
            coach: {
              with: {
                coachProfile: true,
              },
            },
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    if (booking.status === 'CANCELLED') {
      return NextResponse.json({ error: 'Booking already cancelled' }, { status: 400 });
    }

    if (booking.status === 'COMPLETED') {
      return NextResponse.json({ error: 'Cannot modify completed booking' }, { status: 400 });
    }

    const coach = booking.service.coach;
    const coachTimezone = coach.timezone;
    const cancellationWindowHours = coach.coachProfile?.cancellationWindowHours || 24;
    const cutoffTime = new Date(booking.startTimeUtc.getTime() - cancellationWindowHours * 60 * 60 * 1000);
    const now = new Date();
    const isWithinWindow = now > cutoffTime;

    if (action === 'cancel') {
      // Cancel booking
      await db.update(bookings)
        .set({
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancellationReason,
        })
        .where(eq(bookings.id, booking.id));

      // Send cancellation email
      try {
        const refundAmount = isWithinWindow ? 0 : booking.service.priceCents;
        await sendBookingCancellationEmail({
          clientName: booking.clientName,
          clientEmail: booking.clientEmail,
          coachName: coach.name || 'Your Coach',
          serviceTitle: booking.service.title,
          startTimeUtc: booking.startTimeUtc,
          endTimeUtc: booking.endTimeUtc,
          coachTimezone: coachTimezone,
          locationType: booking.service.locationType,
          address: booking.service.address || undefined,
          videoLink: booking.service.videoLink || undefined,
          manageToken: booking.manageToken,
          appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
          refundAmount,
        });
      } catch (emailError) {
        console.error('Failed to send cancellation email:', emailError);
      }

      return NextResponse.json({ 
        success: true, 
        refunded: !isWithinWindow && booking.service.priceCents > 0 
      });
    }

    if (action === 'reschedule') {
      if (!newStartTimeUtc) {
        return NextResponse.json({ error: 'New start time required' }, { status: 400 });
      }

      // Check if within cancellation window for rescheduling
      if (isWithinWindow) {
        return NextResponse.json({ 
          error: `Rescheduling not allowed within ${cancellationWindowHours} hours of the session` 
        }, { status: 400 });
      }

      const newStartTime = new Date(newStartTimeUtc);
      const newEndTime = addMinutes(newStartTime, booking.service.durationMins);
      const dateStr = format(newStartTime, 'yyyy-MM-dd');
      const dayOfWeek = newStartTime.getDay();

      // Verify new slot is available
      // Check for override
      const override = await db.query.availabilityOverrides.findFirst({
        where: and(
          eq(availabilityOverrides.coachId, coach.id),
          eq(availabilityOverrides.date, dateStr)
        ),
      });

      if (override?.isUnavailable) {
        return NextResponse.json({ error: 'Selected time is not available' }, { status: 409 });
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
        return NextResponse.json({ error: 'Selected time is outside coach availability' }, { status: 409 });
      }

      // Check if the requested time falls within any rule
      const slotStartTime = formatInTimeZone(newStartTime, coachTimezone, 'HH:mm');
      const slotEndTime = formatInTimeZone(newEndTime, coachTimezone, 'HH:mm');
      
      const isWithinRule = rules.some(rule => 
        slotStartTime >= rule.startTime && slotEndTime <= rule.endTime
      );

      if (!isWithinRule) {
        return NextResponse.json({ error: 'Selected time is outside coach availability' }, { status: 409 });
      }

      // Check for conflicting bookings (excluding current booking)
      const dayStart = startOfDay(fromZonedTime(parse(dateStr, 'yyyy-MM-dd', new Date()), coachTimezone));
      const dayEnd = endOfDay(fromZonedTime(parse(dateStr, 'yyyy-MM-dd', new Date()), coachTimezone));

      const existingBookings = await db.query.bookings.findMany({
        where: and(
          eq(bookings.coachId, coach.id),
          ne(bookings.status, 'CANCELLED'),
          ne(bookings.id, booking.id), // Exclude current booking
          gte(bookings.startTimeUtc, dayStart),
          lte(bookings.startTimeUtc, dayEnd)
        ),
      });

      const bufferMins = booking.service.bufferMins;
      const hasConflict = existingBookings.some(existingBooking => {
        const bookingStart = existingBooking.startTimeUtc;
        const bookingEnd = existingBooking.endTimeUtc;
        const bufferedStart = addMinutes(bookingStart, -bufferMins);
        const bufferedEnd = addMinutes(bookingEnd, bufferMins);
        
        return isWithinInterval(newStartTime, { start: bufferedStart, end: bufferedEnd }) ||
               isWithinInterval(newEndTime, { start: bufferedStart, end: bufferedEnd }) ||
               (newStartTime <= bufferedStart && newEndTime >= bufferedEnd);
      });

      if (hasConflict) {
        return NextResponse.json({ error: 'Selected time is no longer available' }, { status: 409 });
      }

      // Update booking
      await db.update(bookings)
        .set({
          startTimeUtc: newStartTime,
          endTimeUtc: newEndTime,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, booking.id));

      // Send confirmation email with new time
      try {
        await sendBookingConfirmationEmail({
          clientName: booking.clientName,
          clientEmail: booking.clientEmail,
          coachName: coach.name || 'Your Coach',
          serviceTitle: booking.service.title,
          startTimeUtc: newStartTime,
          endTimeUtc: newEndTime,
          coachTimezone: coachTimezone,
          locationType: booking.service.locationType,
          address: booking.service.address || undefined,
          videoLink: booking.service.videoLink || undefined,
          manageToken: booking.manageToken,
          appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        });
      } catch (emailError) {
        console.error('Failed to send reschedule confirmation email:', emailError);
      }

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Booking management error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ manageToken: string }> }
) {
  try {
    const { manageToken } = await params;

    const booking = await db.query.bookings.findFirst({
      where: eq(bookings.manageToken, manageToken),
      with: {
        service: {
          with: {
            coach: {
              with: {
                coachProfile: true,
              },
            },
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const coach = booking.service.coach;
    const cancellationWindowHours = coach.coachProfile?.cancellationWindowHours || 24;
    const cutoffTime = new Date(booking.startTimeUtc.getTime() - cancellationWindowHours * 60 * 60 * 1000);
    const now = new Date();
    const canCancel = now < cutoffTime;
    const canReschedule = now < cutoffTime && booking.status !== 'COMPLETED';

    return NextResponse.json({
      id: booking.id,
      service: {
        title: booking.service.title,
        durationMins: booking.service.durationMins,
        priceCents: booking.service.priceCents,
        currency: booking.service.currency,
        locationType: booking.service.locationType,
        address: booking.service.address,
        videoLink: booking.service.videoLink,
      },
      coach: {
        name: coach.name,
        timezone: coach.timezone,
      },
      clientName: booking.clientName,
      clientEmail: booking.clientEmail,
      clientPhone: booking.clientPhone,
      intakeNotes: booking.intakeNotes,
      startTimeUtc: booking.startTimeUtc.toISOString(),
      endTimeUtc: booking.endTimeUtc.toISOString(),
      status: booking.status,
      cancelledAt: booking.cancelledAt?.toISOString(),
      cancellationReason: booking.cancellationReason,
      canCancel,
      canReschedule,
      cancellationWindowHours,
      coachId: coach.id,
      serviceId: booking.service.id,
    });
  } catch (error) {
    console.error('Booking fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}