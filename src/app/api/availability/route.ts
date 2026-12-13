import { connection, NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { availabilityRules, availabilityOverrides, bookings, services, users } from '@/db/schema';
import { eq, and, gte, lte, ne } from 'drizzle-orm';
import { format, parse, addMinutes, startOfDay, endOfDay, isWithinInterval } from 'date-fns';
import { fromZonedTime, formatInTimeZone } from 'date-fns-tz';

export async function GET(request: NextRequest) {
  await connection();
  try {
    const searchParams = request.nextUrl.searchParams;
    const coachId = searchParams.get('coachId');
    const serviceId = searchParams.get('serviceId');
    const dateStr = searchParams.get('date'); // YYYY-MM-DD

    if (!coachId || !serviceId || !dateStr) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // Get coach timezone
    const coach = await db.query.users.findFirst({
      where: eq(users.id, coachId),
    });

    if (!coach) {
      return NextResponse.json({ error: 'Coach not found' }, { status: 404 });
    }

    const coachTimezone = coach.timezone;

    // Get service details
    const service = await db.query.services.findFirst({
      where: and(eq(services.id, serviceId), eq(services.coachId, coachId)),
    });

    if (!service) {
      return NextResponse.json({ error: 'Service not found' }, { status: 404 });
    }

    const date = parse(dateStr, 'yyyy-MM-dd', new Date());
    const dayOfWeek = date.getDay(); // 0 = Sunday

    // Check for override
    const override = await db.query.availabilityOverrides.findFirst({
      where: and(
        eq(availabilityOverrides.coachId, coachId),
        eq(availabilityOverrides.date, dateStr)
      ),
    });

    if (override?.isUnavailable) {
      return NextResponse.json({ slots: [], date: dateStr, coachTimezone });
    }

    // Get recurring rules for this day
    let rules = await db.query.availabilityRules.findMany({
      where: and(
        eq(availabilityRules.coachId, coachId),
        eq(availabilityRules.dayOfWeek, dayOfWeek)
      ),
    });

    // If override has custom hours, use those instead
    if (override && !override.isUnavailable && override.startTime && override.endTime) {
      rules = [{
        id: '',
        coachId,
        dayOfWeek,
        startTime: override.startTime,
        endTime: override.endTime,
        createdAt: new Date(),
        updatedAt: new Date(),
      }];
    }

    if (rules.length === 0) {
      return NextResponse.json({ slots: [], date: dateStr, coachTimezone });
    }

    // Get existing bookings for this date
    const dayStart = startOfDay(fromZonedTime(date, coachTimezone));
    const dayEnd = endOfDay(fromZonedTime(date, coachTimezone));

    const existingBookings = await db.query.bookings.findMany({
      where: and(
        eq(bookings.coachId, coachId),
        ne(bookings.status, 'CANCELLED'),
        gte(bookings.startTimeUtc, dayStart),
        lte(bookings.startTimeUtc, dayEnd)
      ),
    });

    // Generate slots from rules
    const allSlots = [];
    const slotDuration = service.durationMins;
    const bufferMins = service.bufferMins;

    function parseTime(timeStr: string) {
      const [hours, minutes] = timeStr.split(':').map(Number);
      return { hours, minutes };
    }

    function createDateInTimezone(date: Date, timeStr: string, timezone: string) {
      const { hours, minutes } = parseTime(timeStr);
      const zonedDate = new Date(date);
      zonedDate.setHours(hours, minutes, 0, 0);
      return fromZonedTime(zonedDate, timezone);
    }

    function getTimeStringInTimezone(date: Date, timezone: string) {
      return formatInTimeZone(date, timezone, 'HH:mm');
    }

    for (const rule of rules) {
      const ruleStart = createDateInTimezone(date, rule.startTime, coachTimezone);
      const ruleEnd = createDateInTimezone(date, rule.endTime, coachTimezone);

      let currentSlot = ruleStart;
      while (addMinutes(currentSlot, slotDuration) <= ruleEnd) {
        const slotEnd = addMinutes(currentSlot, slotDuration);
        
        // Check if slot conflicts with existing bookings (including buffer)
        const hasConflict = existingBookings.some(booking => {
          const bookingStart = booking.startTimeUtc;
          const bookingEnd = booking.endTimeUtc;
          const bufferedStart = addMinutes(bookingStart, -bufferMins);
          const bufferedEnd = addMinutes(bookingEnd, bufferMins);
          
          return isWithinInterval(currentSlot, { start: bufferedStart, end: bufferedEnd }) ||
                 isWithinInterval(slotEnd, { start: bufferedStart, end: bufferedEnd }) ||
                 (currentSlot <= bufferedStart && slotEnd >= bufferedEnd);
        });

        if (!hasConflict) {
          allSlots.push({
            start: currentSlot.toISOString(),
            end: slotEnd.toISOString(),
            startTime: getTimeStringInTimezone(currentSlot, coachTimezone),
            endTime: getTimeStringInTimezone(slotEnd, coachTimezone),
          });
        }

        currentSlot = addMinutes(currentSlot, slotDuration);
      }
    }

    // Sort slots by time
    allSlots.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    return NextResponse.json({ slots: allSlots, date: dateStr, coachTimezone });
  } catch (error) {
    console.error('Availability error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}