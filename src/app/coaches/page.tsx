import { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { db } from '@/db';
import { users, coachProfiles, services } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';

export const metadata: Metadata = {
  title: 'Browse Coaches - FitnessWhizz',
  description: 'Find and book personalized training sessions with certified fitness coaches.',
};

const specialties = [
  'Strength Training',
  'Mobility',
  'HIIT',
  'Yoga',
  'Pilates',
  'Athletic Performance',
  'Weight Loss',
  'Bodybuilding',
  'Rehabilitation',
  'Nutrition',
];

export default async function CoachesPage({
  searchParams,
}: {
  searchParams: Promise<{ specialty?: string; search?: string }>;
}) {
  const { specialty, search } = await searchParams;

  const whereConditions = [
    eq(users.role, 'COACH'),
    eq(coachProfiles.isVerified, true),
  ];

  if (specialty) {
    whereConditions.push(eq(coachProfiles.specialties, specialty));
  }

  const coaches = await db.query.users.findMany({
    where: and(...whereConditions),
    with: {
      coachProfile: true,
      services: {
        where: eq(services.isActive, true),
        limit: 3,
      },
    },
    orderBy: (users, { desc }) => [desc(users.createdAt)],
  });

  // Filter by search term on client side (or could do in DB)
  const filteredCoaches = coaches.filter(coach => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      coach.name?.toLowerCase().includes(searchLower) ||
      coach.coachProfile?.headline?.toLowerCase().includes(searchLower) ||
      coach.coachProfile?.bio?.toLowerCase().includes(searchLower) ||
      coach.coachProfile?.specialties?.some(s => s.toLowerCase().includes(searchLower))
    );
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Top App Bar */}
      <header className="top-app-bar">
        <div className="top-app-bar-content">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-primary">fitness_center</span>
            <span className="font-headline-md font-bold text-on-surface">FitnessWhizz</span>
          </div>
          <nav className="hidden md:flex items-center gap-2">
            <Link href="/coaches" className="px-4 py-1.5 rounded-full font-label-md text-label-md bg-primary-container text-on-primary-container font-bold">Coaches</Link>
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
        {/* Hero */}
        <section className="text-center py-8">
          <h1 className="font-display-lg-mobile md:font-display-lg text-on-surface mb-3">Find Your Coach</h1>
          <p className="font-body-lg text-on-surface-variant max-w-2xl mx-auto">
            Browse certified fitness coaches by specialty, rating, and availability. Book in-person or virtual sessions.
          </p>
        </section>

        {/* Search & Filters */}
        <Card className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search coaches by name, specialty..."
                defaultValue={search || ''}
                className="w-full"
                onChange={(e) => {
                  const url = new URL(window.location.href);
                  if (e.target.value) url.searchParams.set('search', e.target.value);
                  else url.searchParams.delete('search');
                  window.location.href = url.toString();
                }}
              />
            </div>
            <Select value={specialty || ''} onValueChange={(value) => {
              const url = new URL(window.location.href);
              if (value) url.searchParams.set('specialty', value);
              else url.searchParams.delete('specialty');
              window.location.href = url.toString();
            }}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Filter by specialty" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Specialties</SelectItem>
                {specialties.map(s => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent            />
          </div>
        </Card>

        {/* Coaches Grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-headline-md text-on-surface">
              {filteredCoaches.length} Coach{filteredCoaches.length !== 1 ? 'es' : ''} Found
            </h2>
          </div>

          {filteredCoaches.length > 0 ? (
            <div className="grid-services">
              {filteredCoaches.map((coach) => (
                <Link key={coach.id} href={`/coach/${coach.coachProfile?.slug}`} className="card card-hover block">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                    <Avatar className="h-20 w-20 sm:w-24 sm:h-24 shrink-0">
                      <AvatarImage src={coach.avatarUrl || coach.coachProfile?.avatarUrl || ''} alt={coach.name || ''} />
                      <AvatarFallback>{coach.name?.split(' ').map(n => n[0]).join('') || 'C'}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0 text-center sm:text-left">
                      <h3 className="font-headline-sm text-on-surface">{coach.name}</h3>
                      <p className="font-body-sm text-on-surface-variant mt-0.5">{coach.coachProfile?.headline}</p>
                      <div className="flex items-center justify-center sm:justify-start gap-3 mt-2">
                        <Badge variant="primary" className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">star</span>
                          <span className="font-label-lg tabular-nums">{coach.coachProfile?.rating || 4.9}</span>
                          <span className="font-body-sm text-on-surface-variant">({coach.coachProfile?.reviews || 128} reviews)</span>
                        </Badge>
                        <Badge variant="secondary">Verified</Badge>
                      </div>
                      <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
                        {coach.coachProfile?.specialties?.map((specialty) => (
                          <Badge key={specialty} variant="outline" className="text-body-sm">{specialty}</Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-outline-variant/30">
                    <div className="grid grid-cols-3 gap-3">
                      {coach.services.slice(0, 3).map((service) => (
                        <div key={service.id} className="text-center p-3 bg-surface-container-low rounded-lg">
                          <p className="font-label-lg text-on-surface">{service.priceCents === 0 ? 'Free' : `$${(service.priceCents / 100).toFixed(0)}`}</p>
                          <p className="font-body-sm text-on-surface-variant">{service.durationMins} min</p>
                          <p className="font-label-sm text-on-surface-variant truncate">{service.title}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <Card className="p-12 text-center">
              <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-4 block">search_off</span>
              <h3 className="font-headline-sm text-on-surface mb-2">No Coaches Found</h3>
              <p className="font-body-md text-on-surface-variant mb-4">
                {search || specialty ? 'Try adjusting your search or filter criteria.' : 'No coaches available at the moment.'}
              </p>
              {(search || specialty) && (
                <Button variant="outline" onClick={() => window.location.href = '/coaches'}>
                  Clear Filters
                </Button>
              )}
            </Card>
          )}
        </section>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-2 py-2 bg-surface-container-lowest shadow-md">
        <Link href="/coaches" className="flex flex-col items-center justify-center bg-primary-container text-on-primary-container rounded-full px-4 py-1.5 active:scale-95 transition-all duration-200">
          <span className="material-symbols-outlined text-[20px]">person_search</span>
          <span className="font-label-md text-label-md">Coaches</span>
        </Link>
        <Link href="/book" className="flex flex-col items-center justify-center text-on-surface-variant px-4 py-1.5 rounded-full hover:bg-surface-container hover:text-on-surface transition-all duration-200 active:scale-95">
          <span className="material-symbols-outlined text-[20px]">calendar_month</span>
          <span className="font-label-md text-label-md">Book</span>
        </Link>
        <Link href="/sessions" className="flex flex-col items-center justify-center text-on-surface-variant px-4 py-1.5 rounded-full hover:bg-surface-container hover:text-on-surface transition-all duration-200 active:scale-95">
          <span className="material-symbols-outlined text-[20px]">event_available</span>
          <span className="font-label-md text-label-md">Sessions</span>
        </Link>
        <Link href="/dashboard" className="flex flex-col items-center justify-center text-on-surface-variant px-4 py-1.5 rounded-full hover:bg-surface-container hover:text-on-surface transition-all duration-200 active:scale-95">
          <span className="material-symbols-outlined text-[20px]">dashboard</span>
          <span className="font-label-md text-label-md">Dashboard</span>
        </Link>
      </nav>
    </div>
  );
}