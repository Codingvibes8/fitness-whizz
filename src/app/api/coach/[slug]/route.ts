import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { users, coachProfiles } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    
    const coach = await db.query.users.findFirst({
      where: and(
        eq(users.role, 'COACH'),
        eq(coachProfiles.slug, slug)
      ),
      with: {
        coachProfile: true,
      },
    });

    if (!coach) {
      return NextResponse.json({ error: 'Coach not found' }, { status: 404 });
    }

    // Return only public-safe data
    const { coachProfile, ...coachData } = coach;
    return NextResponse.json({
      ...coachData,
      coachProfile: coachProfile ? {
        slug: coachProfile.slug,
        cancellationWindowHours: coachProfile.cancellationWindowHours,
      } : null,
    });
  } catch (error) {
    console.error('Coach fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}