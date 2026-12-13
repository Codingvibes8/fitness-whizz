import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { bookings, services, users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { formatInTimeZone } from 'date-fns-tz';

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
            coach: true,
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const coach = booking.service.coach;
    const startTime = formatInTimeZone(booking.startTimeUtc, 'UTC', "yyyyMMdd'T'HHmmss'Z'");
    const endTime = formatInTimeZone(booking.endTimeUtc, 'UTC', "yyyyMMdd'T'HHmmss'Z'");
    const now = formatInTimeZone(new Date(), 'UTC', "yyyyMMdd'T'HHmmss'Z'");

    const location = booking.service.locationType === 'ONLINE' 
      ? booking.service.videoLink || 'Virtual Session'
      : booking.service.address || 'In-Person Session';

    const description = `
${booking.service.title} with ${coach.name}

Date: ${formatInTimeZone(booking.startTimeUtc, coach.timezone, 'EEEE, MMMM d, yyyy')}
Time: ${formatInTimeZone(booking.startTimeUtc, coach.timezone, 'h:mm a')} - ${formatInTimeZone(booking.endTimeUtc, coach.timezone, 'h:mm a')} (${coach.timezone})
Location: ${location}

Manage your booking: ${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/manage/${booking.manageToken}
    `.trim();

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//FitnessWhizz//Booking System//EN',
      'METHOD:REQUEST',
      `UID:${booking.manageToken}@fitnesswhizz.com`,
      `DTSTAMP:${now}`,
      `DTSTART:${startTime}`,
      `DTEND:${endTime}`,
      `SUMMARY:${booking.service.title} with ${coach.name}`,
      `DESCRIPTION:${description.replace(/\n/g, '\\n')}`,
      `LOCATION:${location}`,
      'STATUS:CONFIRMED',
      'SEQUENCE:0',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    return new NextResponse(icsContent, {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="booking-${booking.manageToken}.ics"`,
      },
    });
  } catch (error) {
    console.error('ICS generation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}