import { format, parse, addMinutes, startOfDay, endOfDay, isWithinInterval } from 'date-fns';
import { utcToZonedTime, zonedTimeToUtc, formatInTimeZone } from 'date-fns-tz';
import { db } from '@/db';
import { availabilityRules, availabilityOverrides, bookings, services } from '@/db/schema';
import { eq, and, gte, lte, ne } from 'drizzle-orm';

export interface TimeSlot {
  start: Date;
  end: Date;
  startTime: string; // HH:mm in coach's timezone
  endTime: string;   // HH:mm in coach's timezone
}

export interface AvailabilityResult {
  slots: TimeSlot[];
  date: string; // YYYY-MM-DD
  coachTimezone: string;
}

function parseTime(timeStr: string): { hours: number; minutes: number } {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return { hours, minutes };
}

function createDateInTimezone(date: Date, timeStr: string, timezone: string): Date {
  const { hours, minutes } = parseTime(timeStr);
  const zonedDate = new Date(date);
  zonedDate.setHours(hours, minutes, 0, 0);
  return zonedTimeToUtc(zonedDate, timezone);
}

function getTimeStringInTimezone(date: Date, timezone: string): string {
  return formatInTimeZone(date, timezone, 'HH:mm');
}

export async function getAvailableSlots(
  coachId: string,
  serviceId: string,
  dateStr: string, // YYYY-MM-DD
  clientTimezone: string
): Promise<AvailabilityResult> {
  // Get coach timezone
  const coach = await db.query.users.findFirst({
    where: eq(services.coachId, coachId),
    with: {
      coachProfile: true,
    },
  });

  if (!coach) {
    throw new Error('Coach not found');
  }

  const coachTimezone = coach.timezone;
  const service = await db.query.services.findFirst({
    where: and(eq(services.id, serviceId), eq(services.coachId, coachId)),
  });

  if (!service) {
    throw new Error('Service not found');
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
    return { slots: [], date: dateStr, coachTimezone };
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
    return { slots: [], date: dateStr, coachTimezone };
  }

  // Get existing bookings for this date
  const dayStart = startOfDay(zonedTimeToUtc(date, coachTimezone));
  const dayEnd = endOfDay(zonedTimeToUtc(date, coachTimezone));

  const existingBookings = await db.query.bookings.findMany({
    where: and(
      eq(bookings.coachId, coachId),
      ne(bookings.status, 'CANCELLED'),
      gte(bookings.startTimeUtc, dayStart),
      lte(bookings.startTimeUtc, dayEnd)
    ),
  });

  // Generate slots from rules
  const allSlots: TimeSlot[] = [];
  const slotDuration = service.durationMins;
  const bufferMins = service.bufferMins;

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
          start: currentSlot,
          end: slotEnd,
          startTime: getTimeStringInTimezone(currentSlot, coachTimezone),
          endTime: getTimeStringInTimezone(slotEnd, coachTimezone),
        });
      }

      currentSlot = addMinutes(currentSlot, slotDuration);
    }
  }

  // Sort slots by time
  allSlots.sort((a, b) => a.start.getTime() - b.start.getTime());

  return { slots: allSlots, date: dateStr, coachTimezone };
}

export async function getWeeklyAvailability(
  coachId: string,
  startDate: Date,
  endDate: Date
): Promise<Map<string, TimeSlot[]>> {
  const coach = await db.query.users.findFirst({
    where: eq(services.coachId, coachId),
  });

  if (!coach) {
    throw new Error('Coach not found');
  }

  const coachTimezone = coach.timezone;
  const servicesList = await db.query.services.findMany({
    where: and(eq(services.coachId, coachId), eq(services.isActive, true)),
  });

  const weeklySlots = new Map<string, TimeSlot[]>();

  const currentDate = startOfDay(startDate);
  const end = endOfDay(endDate);

  while (currentDate <= end) {
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    
    // Get overrides for this date
    const override = await db.query.availabilityOverrides.findFirst({
      where: and(
        eq(availabilityOverrides.coachId, coachId),
        eq(availabilityOverrides.date, dateStr)
      ),
    });

    if (override?.isUnavailable) {
      weeklySlots.set(dateStr, []);
      currentDate.setDate(currentDate.getDate() + 1);
      continue;
    }

    const dayOfWeek = currentDate.getDay();
    const rules = await db.query.availabilityRules.findMany({
      where: and(
        eq(availabilityRules.coachId, coachId),
        eq(availabilityRules.dayOfWeek, dayOfWeek)
      ),
    });

    let activeRules = rules;
    if (override && !override.isUnavailable && override.startTime && override.endTime) {
      activeRules = [{
        id: '',
        coachId,
        dayOfWeek,
        startTime: override.startTime,
        endTime: override.endTime,
        createdAt: new Date(),
        updatedAt: new Date(),
      }];
    }

    if (activeRules.length > 0) {
      // Get bookings for this day
      const dayStartUtc = startOfDay(zonedTimeToUtc(currentDate, coachTimezone));
      const dayEndUtc = endOfDay(zonedTimeToUtc(currentDate, coachTimezone));

      const existingBookings = await db.query.bookings.findMany({
        where: and(
          eq(bookings.coachId, coachId),
          ne(bookings.status, 'CANCELLED'),
          gte(bookings.startTimeUtc, dayStartUtc),
          lte(bookings.startTimeUtc, dayEndUtc)
        ),
      });

      const daySlots: TimeSlot[] = [];
      for (const service of servicesList) {
        const slotDuration = service.durationMins;
        const bufferMins = service.bufferMins;

        for (const rule of activeRules) {
          const ruleStart = createDateInTimezone(currentDate, rule.startTime, coachTimezone);
          const ruleEnd = createDateInTimezone(currentDate, rule.endTime, coachTimezone);

          let currentSlot = ruleStart;
          while (addMinutes(currentSlot, slotDuration) <= ruleEnd) {
            const slotEnd = addMinutes(currentSlot, slotDuration);
            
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
              daySlots.push({
                start: currentSlot,
                end: slotEnd,
                startTime: getTimeStringInTimezone(currentSlot, coachTimezone),
                endTime: getTimeStringInTimezone(slotEnd, coachTimezone),
              });
            }

            currentSlot = addMinutes(currentSlot, slotDuration);
          }
        }
      }

      daySlots.sort((a, b) => a.start.getTime() - b.start.getTime());
      weeklySlots.set(dateStr, daySlots);
    } else {
      weeklySlots.set(dateStr, []);
    }

    currentDate.setDate(currentDate.getDate() + 1);
  }

  return weeklySlots;
}