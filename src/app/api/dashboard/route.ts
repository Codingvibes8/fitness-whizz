import { connection, NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/db';
import { users, coachProfiles, services, bookings, availabilityRules, availabilityOverrides } from '@/db/schema';
import { eq, and, gte, lte, ne, desc, count, sum } from 'drizzle-orm';
import { format, startOfWeek, endOfWeek, startOfDay, endOfDay } from 'date-fns';

export async function GET(request: NextRequest) {
  await connection();
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user with coach profile
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
      with: {
        coachProfile: true,
      },
    });

    if (!user || user.role !== 'COACH') {
      return NextResponse.json({ error: 'Coach access required' }, { status: 403 });
    }

    const coachId = user.id;

    // Get services
    const coachServices = await db.query.services.findMany({
      where: eq(services.coachId, coachId),
      orderBy: (services, { asc }) => [asc(services.sortOrder)],
    });

    // Get availability rules
    const rules = await db.query.availabilityRules.findMany({
      where: eq(availabilityRules.coachId, coachId),
    });

    // Get availability overrides
    const overrides = await db.query.availabilityOverrides.findMany({
      where: eq(availabilityOverrides.coachId, coachId),
      orderBy: (overrides, { asc }) => [asc(overrides.date)],
    });

    // Get upcoming bookings (next 7 days)
    const weekStart = startOfWeek(new Date(), { weekStartsOn: 0 });
    const weekEnd = endOfWeek(new Date(), { weekStartsOn: 0 });
    
    const upcomingBookings = await db.query.bookings.findMany({
      where: and(
        eq(bookings.coachId, coachId),
        ne(bookings.status, 'CANCELLED'),
        gte(bookings.startTimeUtc, new Date()),
        lte(bookings.startTimeUtc, weekEnd)
      ),
      with: {
        service: true,
      },
      orderBy: (bookings, { asc }) => [asc(bookings.startTimeUtc)],
      limit: 20,
    });

    // Get today's sessions
    const todayStart = startOfDay(new Date());
    const todayEnd = endOfDay(new Date());
    
    const todayBookings = await db.query.bookings.findMany({
      where: and(
        eq(bookings.coachId, coachId),
        ne(bookings.status, 'CANCELLED'),
        gte(bookings.startTimeUtc, todayStart),
        lte(bookings.startTimeUtc, todayEnd)
      ),
    });

    // Calculate weekly revenue
    const weeklyRevenueResult = await db.select({ total: sum(services.priceCents) })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .where(and(
        eq(bookings.coachId, coachId),
        eq(bookings.status, 'CONFIRMED'),
        gte(bookings.startTimeUtc, weekStart),
        lte(bookings.startTimeUtc, weekEnd)
      ));

    const weeklyRevenue = weeklyRevenueResult[0]?.total || 0;

    // Calculate utilization (simplified: booked hours / available hours)
    const totalAvailableMinutes = rules.reduce((acc, rule) => {
      const start = parseTime(rule.startTime);
      const end = parseTime(rule.endTime);
      return acc + (end.hours * 60 + end.minutes) - (start.hours * 60 + start.minutes);
    }, 0);

    const bookedMinutes = upcomingBookings.reduce((acc, booking) => {
      return acc + booking.service.durationMins;
    }, 0);

    const utilization = totalAvailableMinutes > 0 
      ? Math.round((bookedMinutes / (totalAvailableMinutes * 7)) * 100) 
      : 0;

    // Format bookings for frontend
    const formattedBookings = upcomingBookings.map(booking => ({
      id: booking.id,
      service: {
        title: booking.service.title,
        durationMins: booking.service.durationMins,
        priceCents: booking.service.priceCents,
      },
      clientName: booking.clientName,
      clientEmail: booking.clientEmail,
      startTimeUtc: booking.startTimeUtc.toISOString(),
      endTimeUtc: booking.endTimeUtc.toISOString(),
      status: booking.status,
      clientAvatar: null, // Could be fetched from client user profile
    }));

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        timezone: user.timezone,
        stripeAccountId: user.stripeAccountId,
      },
      coachProfile: user.coachProfile ? {
        slug: user.coachProfile.slug,
        headline: user.coachProfile.headline,
        bio: user.coachProfile.bio,
        cancellationWindowHours: user.coachProfile.cancellationWindowHours,
        specialties: user.coachProfile.specialties || [],
        isVerified: user.coachProfile.isVerified,
      } : null,
      stats: {
        todaySessions: todayBookings.length,
        weeklyRevenue,
        utilization: Math.min(utilization, 100),
      },
      upcomingSessions: formattedBookings,
      services: coachServices.map(s => ({
        id: s.id,
        title: s.title,
        description: s.description,
        durationMins: s.durationMins,
        priceCents: s.priceCents,
        currency: s.currency,
        bufferMins: s.bufferMins,
        locationType: s.locationType,
        address: s.address,
        videoLink: s.videoLink,
        isActive: s.isActive,
        sortOrder: s.sortOrder,
      })),
      availabilityRules: rules.map(r => ({
        id: r.id,
        dayOfWeek: r.dayOfWeek,
        startTime: r.startTime,
        endTime: r.endTime,
      })),
      availabilityOverrides: overrides.map(o => ({
        id: o.id,
        date: o.date,
        isUnavailable: o.isUnavailable,
        startTime: o.startTime,
        endTime: o.endTime,
        note: o.note,
      })),
      bufferMins: coachServices[0]?.bufferMins || 15,
    });
  } catch (error) {
    console.error('Dashboard fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function parseTime(timeStr: string) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return { hours, minutes };
}