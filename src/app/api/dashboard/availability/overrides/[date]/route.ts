import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/db';
import { availabilityOverrides, users } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ date: string }> }
) {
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

    const { date } = await params;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: 'Invalid date format' }, { status: 400 });
    }

    await db.delete(availabilityOverrides)
      .where(and(
        eq(availabilityOverrides.coachId, userId),
        eq(availabilityOverrides.date, date)
      ));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Override deletion error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}