import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/db';
import { users, coachProfiles } from '@/db/schema';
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
    const { name, headline, bio, cancellationWindowHours, specialties, timezone } = body;

    // Update user
    if (name !== undefined || timezone !== undefined) {
      await db.update(users)
        .set({
          name: name ?? user.name,
          timezone: timezone ?? user.timezone,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));
    }

    // Update or create coach profile
    const existingProfile = await db.query.coachProfiles.findFirst({
      where: eq(coachProfiles.userId, userId),
    });

    if (existingProfile) {
      await db.update(coachProfiles)
        .set({
          headline: headline ?? existingProfile.headline,
          bio: bio ?? existingProfile.bio,
          cancellationWindowHours: cancellationWindowHours ?? existingProfile.cancellationWindowHours,
          specialties: specialties ?? existingProfile.specialties,
          updatedAt: new Date(),
        })
        .where(eq(coachProfiles.userId, userId));
    } else {
      // Generate slug from name
      const slug = name?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `coach-${userId.slice(0, 8)}`;
      
      await db.insert(coachProfiles).values({
        userId,
        slug,
        headline,
        bio,
        cancellationWindowHours: cancellationWindowHours ?? 24,
        specialties: specialties ?? [],
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}