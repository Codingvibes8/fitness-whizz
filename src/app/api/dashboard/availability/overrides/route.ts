import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/db';
import { availabilityOverrides, users } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
    });

    if (!user || user.role !== 'COACH') {
      return NextResponse.json({ error: 'Coach access required' }, { status: 403 });
    }

    const body = await request.json();
    const { date, isUnavailable, startTime, endTime, note } = body;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: 'Invalid date format (YYYY-MM-DD)' }, { status: 400 });
    }

    if (!isUnavailable && (!startTime || !endTime)) {
      return NextResponse.json({ error: 'Custom hours require start and end times' }, { status: 400 });
    }

    // Upsert override
    const existingOverride = await db.query.availabilityOverrides.findFirst({
      where: and(
        eq(availabilityOverrides.coachId, userId),
        eq(availabilityOverrides.date, date)
      ),
    });

    if (existingOverride) {
      await db.update(availabilityOverrides)
        .set({
          isUnavailable: isUnavailable ?? false,
          startTime: isUnavailable ? null : startTime,
          endTime: isUnavailable ? null : endTime,
          note: note || null,
          updatedAt: new Date(),
        })
        .where(eq(availabilityOverrides.id, existingOverride.id));
    } else {
      await db.insert(availabilityOverrides).values({
        coachId: userId,
        date,
        isUnavailable: isUnavailable ?? false,
        startTime: isUnavailable ? null : startTime,
        endTime: isUnavailable ? null : endTime,
        note: note || null,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Override creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}