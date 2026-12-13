import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/db';
import { users, services } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function PATCH(request: NextRequest) {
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
    const { bufferMins } = body;

    if (typeof bufferMins !== 'number' || bufferMins < 0 || bufferMins > 60) {
      return NextResponse.json({ error: 'Invalid buffer minutes' }, { status: 400 });
    }

    // Update all services for this coach
    await db.update(services)
      .set({ bufferMins, updatedAt: new Date() })
      .where(eq(services.coachId, userId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Buffer update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}