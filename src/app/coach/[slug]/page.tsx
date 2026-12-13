import { Metadata } from 'next';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { db } from '@/db';
import { users, coachProfiles, services } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

interface CoachPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CoachPageProps): Promise<Metadata> {
  const { slug } = await params;
  const coach = await db.query.users.findFirst({
    where: and(eq(users.role, 'COACH'), eq(coachProfiles.slug, slug)),
    with: { coachProfile: true },
  });
  
  if (!coach?.coachProfile) {
    return { title: 'Coach Not Found' };
  }
  
  return {
    title: `${coach.name} - Book a Session | FitnessWhizz`,
    description: coach.coachProfile.bio || `Book a session with ${coach.name}, a certified fitness coach.`,
    openGraph: {
      title: `${coach.name} - FitnessWhizz`,
      description: coach.coachProfile.bio || `Book a session with ${coach.name}.`,
      type: 'profile',
    },
  };
}

export default function CoachProfilePage({ params }: CoachPageProps) {
  return (
    <>
      <Suspense fallback={null}>
        <DynamicConnection />
      </Suspense>
      <Suspense fallback={<main className="container-main pt-5"><Card className="p-6 text-center">Loading coach profile...</Card></main>}>
        <CoachProfileContent params={params} />
      </Suspense>
    </>
  );
}

async function DynamicConnection() {
  await connection();
  return null;
}

async function CoachProfileContent({ params }: CoachPageProps) {
  const { slug } = await params;
  
  const coach = await db.query.users.findFirst({
    where: and(
      eq(users.role, 'COACH'),
      eq(coachProfiles.slug, slug)
    ),
    with: {
      coachProfile: true,
      services: {
        where: eq(services.isActive, true),
        orderBy: (services, { asc }) => [asc(services.sortOrder)],
      },
    },
  });

  if (!coach) {
    notFound();
  }

  const coachProfile = coach.coachProfile;
  const coachServices = coach.services || [];

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-10">
      {/* Top App Bar */}
      <header className="top-app-bar">
        <div className="top-app-bar-content">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-primary">fitness_center</span>
            <span className="font-headline-md font-bold text-on-surface">FitnessWhizz</span>
          </div>
          <nav className="hidden md:flex items-center gap-2">
            <Link href="/coaches" className="px-4 py-1.5 rounded-full font-label-md text-label-md text-on-surface-variant hover:bg-surface-container transition-colors">Coaches</Link>
            <Link href="/book" className="px-4 py-1.5 rounded-full font-label-md text-label-md text-on-surface-variant hover:bg-surface-container transition-colors">Book</Link>
            <Link href="/sessions" className="px-4 py-1.5 rounded-full font-label-md text-label-md text-on-surface-variant hover:bg-surface-container transition-colors">Sessions</Link>
            <Link href="/dashboard" className="px-4 py-1.5 rounded-full font-label-md text-label-md text-on-surface-variant hover:bg-surface-container transition-colors">Dashboard</Link>
          </nav>
          <Button variant="ghost" size="icon" asChild>
            <Link href="/sign-in">
              <span className="material-symbols-outlined">person</span>
            </Link>
          </Button>
        </div>
      </header>

      <main className="container-main pt-5 space-y-6">
        {/* Hero Section */}
        <section className="card">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <div className="relative shrink-0 self-start">
              <Avatar className="h-20 w-20 sm:w-24 sm:h-24">
                <AvatarImage src={coach.avatarUrl || coachProfile?.avatarUrl || ''} alt={coach.name || 'Coach'} />
                <AvatarFallback>{coach.name?.split(' ').map(n => n[0]).join('') || 'C'}</AvatarFallback>
              </Avatar>
              {coachProfile?.isVerified && (
                <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary-container text-on-primary flex items-center justify-center shadow-sm" title="Verified Coach">
                  <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="font-headline-lg text-on-surface tracking-tight">{coach.name}</h1>
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-1.5">
                {coachProfile?.isVerified && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                    Verified Coach
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
                {coachProfile?.specialties?.map((specialty) => (
                  <Badge key={specialty} variant="outline" className="text-body-sm">{specialty}</Badge>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Bio Section */}
        {coachProfile?.bio && (
          <section className="card">
            <h2 className="font-headline-sm text-on-surface mb-2">About {coach.name?.split(' ')[0]}</h2>
            <p className="font-body-md text-on-surface-variant leading-relaxed">{coachProfile.bio}</p>
          </section>
        )}

        {/* Services & Packages */}
        <section aria-labelledby="services-heading">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-headline-md text-on-surface" id="services-heading">Services &amp; Packages</h2>
            <span className="font-label-sm text-on-surface-variant">{coachServices.length} option{coachServices.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="grid-services" id="services-list">
            {coachServices.map((service, index) => (
              <article 
                key={service.id} 
                className="card card-hover flex flex-col justify-between gap-4 cursor-pointer"
                data-price={service.priceCents}
                data-service={service.title}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      service.locationType === 'ONLINE' ? 'bg-secondary-container text-secondary' :
                      service.locationType === 'IN_PERSON' ? 'bg-primary-fixed/40 text-primary' :
                      'bg-primary-container text-on-primary'
                    }`}>
                      <span className="material-symbols-outlined">
                        {service.locationType === 'ONLINE' ? 'videocam' : 
                         service.locationType === 'IN_PERSON' ? 'fitness_center' : 'bolt'}
                      </span>
                    </div>
                    <span className="font-headline-sm text-on-surface tabular-nums">
                      {service.priceCents === 0 ? 'Free' : `$${(service.priceCents / 100).toFixed(0)}`}
                    </span>
                  </div>
                  <h3 className="font-headline-sm text-on-surface mt-3">{service.title}</h3>
                  <p className="font-body-sm text-on-surface-variant mt-1 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px]">schedule</span>
                    {service.durationMins} min
                  </p>
                  {service.description && (
                    <p className="font-body-sm text-on-surface-variant mt-2 line-clamp-2">{service.description}</p>
                  )}
                </div>
                <Button 
                  className="w-full h-12" 
                  asChild
                  onClick={() => {}}
                >
                  <Link href={`/book/${coachProfile?.slug}/${service.id}`}>
                    Book
                  </Link>
                </Button>
              </article>
            ))}
          </div>
          
          {coachServices.length === 0 && (
            <div className="card text-center py-12">
              <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-4 block">event_available</span>
              <h3 className="font-headline-sm text-on-surface mb-2">No Services Available</h3>
              <p className="font-body-md text-on-surface-variant">This coach hasn't added any bookable services yet.</p>
            </div>
          )}
        </section>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-2 py-2 bg-surface-container-lowest shadow-md">
        <Link href="/coaches" className="flex flex-col items-center justify-center text-on-surface-variant px-4 py-1.5 rounded-full hover:bg-surface-container hover:text-on-surface transition-all duration-200 active:scale-95">
          <span className="material-symbols-outlined text-[20px]">person_search</span>
          <span className="font-label-md text-label-md mt-0.5">Coaches</span>
        </Link>
        <Link href="/book" className="flex flex-col items-center justify-center text-on-surface-variant px-4 py-1.5 rounded-full hover:bg-surface-container hover:text-on-surface transition-all duration-200 active:scale-95">
          <span className="material-symbols-outlined text-[20px]">calendar_month</span>
          <span className="font-label-md text-label-md mt-0.5">Book</span>
        </Link>
        <Link href="/sessions" className="flex flex-col items-center justify-center text-on-surface-variant px-4 py-1.5 rounded-full hover:bg-surface-container hover:text-on-surface transition-all duration-200 active:scale-95">
          <span className="material-symbols-outlined text-[20px]">event_available</span>
          <span className="font-label-md text-label-md mt-0.5">Sessions</span>
        </Link>
        <Link href="/dashboard" className="flex flex-col items-center justify-center text-on-surface-variant px-4 py-1.5 rounded-full hover:bg-surface-container hover:text-on-surface transition-all duration-200 active:scale-95">
          <span className="material-symbols-outlined text-[20px]">dashboard</span>
          <span className="font-label-md text-label-md mt-0.5">Dashboard</span>
        </Link>
      </nav>
    </div>
  );
}