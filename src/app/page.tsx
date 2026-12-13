import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

const coaches = [
  {
    id: '1',
    name: 'Alex Rivera, CSCS',
    headline: 'Strength & Conditioning Specialist',
    bio: 'Certified Strength & Conditioning Specialist with 8+ years helping busy professionals and athletes build sustainable strength, pain-free mobility, and lasting conditioning.',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA2RMDAx2Xv2qgJg0317KQie8IAVrIU7K94XlhNLpwn1YJK0ClPvWVDKTemVqlXOOq7CNVdwVLamYNqOuftrzAgdJ2S31Hq3RGkFHxWkN7WnIjAtBb0ovPtQ4NH6Il4eaiBkLqT5ZN5vp_BVq0WHN3I83Pgh0RuIyz_2JyfQwOr3bcd83tfVZMbicmU8Rbe0sQhCCWhPs3hv-4_VASxde4TFclDnet8o5qAjOBjLSek',
    rating: 4.9,
    reviews: 128,
    specialties: ['Strength Training', 'Mobility', 'HIIT'],
    services: [
      { title: '1-on-1 In-Person Session', duration: 60, price: 95, type: 'IN_PERSON' },
      { title: 'Virtual Coaching Call', duration: 45, price: 65, type: 'ONLINE' },
      { title: '5-Session Transformation Pack', duration: 60, price: 400, type: 'PACKAGE', savings: '15%' },
    ],
    slug: 'alex-rivera',
  },
  {
    id: '2',
    name: 'Marcus Vance',
    headline: 'Performance Coach',
    bio: 'Former collegiate athlete turned performance coach. Specializes in athletic development, injury prevention, and peak performance optimization.',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB9pQ3MIrMMPneetjNOlZmVXsr7vsuHIjGF3408hpEEtsJ3mO7IL0uRed9K8qxmld2sHbPMeyqPwDSKydYp7OCZ2hdeCHFJ7841f5vDAb-yDPGm6xwYjEuhjGZ78x56kSzRcuTK6TYVD-x4R_vPZd7L4xhYL0ynNivegUbMeeotsNwvttoUxbP1SGiz-2Fl7ibzRGAqfAlULZjmQrdXEyZKsBSrOp77XxxWrEUgTg-A',
    rating: 4.8,
    reviews: 94,
    specialties: ['Athletic Performance', 'Speed & Agility', 'Injury Prevention'],
    services: [
      { title: 'Athletic Assessment', duration: 90, price: 150, type: 'IN_PERSON' },
      { title: 'Performance Programming', duration: 60, price: 120, type: 'HYBRID' },
      { title: '12-Week Performance Plan', duration: 60, price: 800, type: 'PACKAGE', savings: '20%' },
    ],
    slug: 'marcus-vance',
  },
  {
    id: '3',
    name: 'Elena Rostova',
    headline: 'Holistic Wellness Coach',
    bio: 'Yoga therapist and nutrition coach helping clients achieve balance through mindful movement, breathwork, and sustainable nutrition habits.',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCK1U61-HiXxzz3FfiV0cRKZwNRuB9Kbh1XMELi5G04tt5BpX4xLVwtgSOP3h-vXbTyJC7BT8GLIV8xfp0I31rzzDrTHWGIv8x0y945je7n_aPG2VVeV-VHT7zTbpG5w3mtIDzpS3G2jaEiqywJbO2uotYvhGs0Kd0DLtBxZnsYPBUHTJs9pQS_uRQ7a4YXACnPnH4BHPCskQr9XB2BjV2mUUuHC6OMGFpPLkaNjVzE',
    rating: 4.9,
    reviews: 156,
    specialties: ['Yoga Therapy', 'Nutrition', 'Mindfulness'],
    services: [
      { title: 'Initial Wellness Consultation', duration: 60, price: 85, type: 'ONLINE' },
      { title: 'Private Yoga Session', duration: 60, price: 90, type: 'HYBRID' },
      { title: '8-Week Transformation', duration: 60, price: 650, type: 'PACKAGE', savings: '10%' },
    ],
    slug: 'elena-rostova',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-16 md:py-24">
        <div className="container-main">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="success" className="mb-6 inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">verified</span>
              500+ Coaches • 50,000+ Sessions Booked
            </Badge>
            <h1 className="font-display-lg-mobile md:font-display-lg text-on-surface mb-6">
              Find Your Perfect{' '}
              <span className="text-primary">Fitness Coach</span>
            </h1>
            <p className="font-body-lg text-on-surface-variant mb-8 max-w-2xl mx-auto">
              Book personalized training sessions with certified coaches. In-person, virtual, or hybrid options. No subscriptions, no commitments — just results.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" asChild>
                <Link href="/coaches">Browse Coaches</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/dashboard">Coach Dashboard</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Coaches */}
      <section className="py-12 md:py-16 bg-surface-container-lowest">
        <div className="container-main">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="font-headline-lg text-on-surface">Featured Coaches</h2>
              <p className="font-body-md text-on-surface-variant mt-1">Top-rated coaches available for booking this week</p>
            </div>
            <Button variant="ghost" asChild>
              <Link href="/coaches">View All →</Link>
            </Button>
          </div>

          <div className="grid-services">
            {coaches.map((coach) => (
              <Link key={coach.id} href={`/coach/${coach.slug}`} className="card card-hover block">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                  <Avatar className="h-20 w-20 sm:h-24 sm:w-24 shrink-0">
                    <AvatarImage src={coach.avatar} alt={coach.name} />
                    <AvatarFallback>{coach.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 text-center sm:text-left">
                    <h3 className="font-headline-sm text-on-surface">{coach.name}</h3>
                    <p className="font-body-sm text-on-surface-variant mt-0.5">{coach.headline}</p>
                    <div className="flex items-center justify-center sm:justify-start gap-3 mt-2">
                      <Badge variant="primary" className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">star</span>
                        {coach.rating} ({coach.reviews})
                      </Badge>
                      <Badge variant="secondary">Verified</Badge>
                    </div>
                    <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
                      {coach.specialties.map((specialty) => (
                        <Badge key={specialty} variant="outline" className="text-body-sm">{specialty}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-outline-variant/30">
                  <div className="grid grid-cols-3 gap-3">
                    {coach.services.slice(0, 3).map((service) => (
                      <div key={service.title} className="text-center p-3 bg-surface-container-low rounded-lg">
                        <p className="font-label-lg text-on-surface">${service.price}</p>
                        <p className="font-body-sm text-on-surface-variant">{service.duration} min</p>
                        <p className="font-label-sm text-on-surface-variant truncate">{service.title}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-12 md:py-16">
        <div className="container-main">
          <div className="text-center mb-12">
            <h2 className="font-headline-lg text-on-surface">How It Works</h2>
            <p className="font-body-md text-on-surface-variant mt-2">Book your session in 3 simple steps</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: 'search',
                title: 'Find a Coach',
                description: 'Browse certified coaches by specialty, rating, and availability. View detailed profiles and services.',
              },
              {
                icon: 'event',
                title: 'Book a Time',
                description: 'Pick a date and time that works for you. Real-time availability with timezone support.',
              },
              {
                icon: 'fitness_center',
                title: 'Train & Transform',
                description: 'Join your session in-person or via video. Track progress and book follow-ups seamlessly.',
              },
            ].map((step, index) => (
              <Card key={index} className="text-center p-6">
                <div className="w-14 h-14 rounded-xl bg-primary-container/15 text-primary flex items-center justify-center mx-auto mb-4">
                  <span className="material-symbols-outlined text-[28px]">{step.icon}</span>
                </div>
                <h3 className="font-headline-sm text-on-surface mb-2">{step.title}</h3>
                <p className="font-body-md text-on-surface-variant">{step.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 md:py-16 bg-surface-container-lowest">
        <div className="container-main">
          <Card className="bg-primary-container text-on-primary-container p-8 md:p-12 text-center">
            <h2 className="font-headline-lg md:font-display-lg-mobile text-on-primary-container mb-4">
              Ready to Start Your Journey?
            </h2>
            <p className="font-body-lg text-on-primary-container/90 mb-6 max-w-2xl mx-auto">
              Join thousands of clients achieving their fitness goals with personalized coaching.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" variant="secondary" asChild>
                <Link href="/coaches">Find a Coach</Link>
              </Button>
              <Button size="lg" variant="outline" className="border-on-primary-container/30 text-on-primary-container hover:bg-on-primary-container/10" asChild>
                <Link href="/dashboard">Become a Coach</Link>
              </Button>
            </div>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-outline-variant/30">
        <div className="container-main">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">fitness_center</span>
              <span className="font-headline-md font-bold text-on-surface">FitnessWhizz</span>
            </div>
            <p className="font-body-sm text-on-surface-variant text-center md:text-left">
              © 2024 FitnessWhizz. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <a href="#" className="font-body-sm text-on-surface-variant hover:text-on-surface">Privacy</a>
              <a href="#" className="font-body-sm text-on-surface-variant hover:text-on-surface">Terms</a>
              <a href="#" className="font-body-sm text-on-surface-variant hover:text-on-surface">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}