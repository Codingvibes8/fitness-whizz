import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/db';
import { users, services } from '@/db/schema';
import { eq, asc, count } from 'drizzle-orm';
import { serviceSchema } from '@/lib/validations';

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const coachServices = await db.query.services.findMany({
      where: eq(services.coachId, userId),
      orderBy: (services, { asc }) => [asc(services.sortOrder)],
    });

    return NextResponse.json(coachServices);
  } catch (error) {
    console.error('Services fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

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
    
    // Validate input
    const validation = serviceSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error.issues[0]?.message ?? validation.error.message }, { status: 400 });
    }

    const { title, description, durationMins, priceCents, currency, bufferMins, locationType, address, videoLink, isActive } = validation.data;

    // Get max sort order
    const maxSortResult = await db.select({ max: count(services.id) })
      .from(services)
      .where(eq(services.coachId, userId));

    const newService = await db.insert(services).values({
      coachId: userId,
      title,
      description,
      durationMins,
      priceCents,
      currency: currency || 'USD',
      bufferMins: bufferMins ?? 15,
      locationType: locationType || 'ONLINE',
      address,
      videoLink,
      isActive: isActive ?? true,
      sortOrder: (maxSortResult[0]?.max || 0) + 1,
    }).returning();

    return NextResponse.json(newService[0]);
  } catch (error) {
    console.error('Service creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}