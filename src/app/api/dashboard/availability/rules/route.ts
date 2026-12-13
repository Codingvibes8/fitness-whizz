import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/db';
import { availabilityRules, users } from '@/db/schema';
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
    const { rules } = body;

    if (!Array.isArray(rules)) {
      return NextResponse.json({ error: 'Rules must be an array' }, { status: 400 });
    }

    // Delete existing rules for this coach
    await db.delete(availabilityRules).where(eq(availabilityRules.coachId, userId));

    // Insert new rules
    if (rules.length > 0) {
      const rulesToInsert = rules.map((rule: { dayOfWeek: number; startTime: string; endTime: string }) => ({
        coachId: userId,
        dayOfWeek: rule.dayOfWeek,
        startTime: rule.startTime,
        endTime: rule.endTime,
      }));

      await db.insert(availabilityRules).values(rulesToInsert);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Availability rules update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}