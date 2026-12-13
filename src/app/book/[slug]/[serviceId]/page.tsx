'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/components/ui/use-toast';

interface BookingPageProps {
  params: Promise<{ slug: string; serviceId: string }>;
}

interface Service {
  id: string;
  title: string;
  description: string | null;
  durationMins: number;
  priceCents: number;
  currency: string;
  bufferMins: number;
  locationType: string;
  address: string | null;
  videoLink: string | null;
}

interface Coach {
  id: string;
  name: string | null;
  avatarUrl: string | null;
  timezone: string;
  coachProfile: {
    slug: string;
    cancellationWindowHours: number;
  } | null;
}

interface TimeSlot {
  start: string;
  end: string;
  startTime: string;
  endTime: string;
}

interface AvailabilityResponse {
  slots: TimeSlot[];
  date: string;
  coachTimezone: string;
}

export default function BookingPage({ params }: BookingPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const [service, setService] = useState<Service | null>(null);
  const [coach, setCoach] = useState<Coach | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    intakeNotes: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [weekOffset, setWeekOffset] = useState(0);

  useEffect(() => {
    async function fetchData() {
      try {
        const { slug, serviceId } = await params;
        const [serviceRes, coachRes] = await Promise.all([
          fetch(`/api/services/${serviceId}`),
          fetch(`/api/coach/${slug}`),
        ]);
        
        if (!serviceRes.ok || !coachRes.ok) {
          throw new Error('Failed to fetch data');
        }
        
        const serviceData = await serviceRes.json();
        const coachData = await coachRes.json();
        
        setService(serviceData);
        setCoach(coachData);
        
        // Set default date to today
        const today = new Date();
        today.setDate(today.getDate() + weekOffset * 7);
        const dateStr = today.toISOString().split('T')[0];
        setSelectedDate(dateStr);
        await fetchAvailability(dateStr);
      } catch (error) {
        toast({ title: 'Error', description: 'Failed to load booking details', variant: 'destructive' });
        router.back();
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [params, weekOffset]);

  const fetchAvailability = async (dateStr: string) => {
    if (!service || !coach) return;
    
    try {
      const res = await fetch(
        `/api/availability?coachId=${coach.id}&serviceId=${service.id}&date=${dateStr}`
      );
      if (res.ok) {
        const data = await res.json();
        setAvailability(data);
        // Reset selected slot when date changes
        setSelectedSlot(null);
      }
    } catch (error) {
      console.error('Failed to fetch availability:', error);
    }
  };

  const handleDateChange = async (dateStr: string) => {
    setSelectedDate(dateStr);
    await fetchAvailability(dateStr);
  };

  const handleSlotSelect = (slot: TimeSlot) => {
    setSelectedSlot(slot);
  };

  const handleWeekChange = (delta: number) => {
    setWeekOffset(prev => prev + delta);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Invalid email address';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || !selectedSlot || !service || !coach) return;
    
    setBookingLoading(true);
    try {
      const startTimeUtc = new Date(`${selectedDate}T${selectedSlot.startTime}:00`);
      
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: service.id,
          clientName: formData.name,
          clientEmail: formData.email,
          clientPhone: formData.phone,
          intakeNotes: formData.intakeNotes,
          startTimeUtc: startTimeUtc.toISOString(),
        }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Booking failed');
      }
      
      if (service.priceCents > 0 && data.checkoutUrl) {
        // Redirect to Stripe Checkout
        window.location.href = data.checkoutUrl;
      } else {
        // Free session - redirect to confirmation
        router.push(`/booking/confirmed?bookingId=${data.bookingId}`);
      }
    } catch (error) {
      toast({ 
        title: 'Booking Failed', 
        description: error instanceof Error ? error.message : 'Please try again', 
        variant: 'destructive' 
      });
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto min-h-screen flex flex-col bg-background">
        <header className="sticky top-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md shadow-sm">
          <div className="flex items-center justify-between h-14 px-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href={`/coach/${(await params).slug}`}>
                <span className="material-symbols-outlined">arrow_back</span>
              </Link>
            </Button>
            <h1 className="font-headline-sm text-headline-sm text-on-surface">Book Session</h1>
            <div className="w-8"></div>
          </div>
        </header>
        <main className="flex-1 px-4 pt-5 space-y-6">
          <div className="animate-pulse space-y-6">
            <div className="h-12 bg-surface-container-low rounded-full"></div>
            <div className="h-40 bg-surface-container-low rounded-xl"></div>
            <div className="h-60 bg-surface-container-low rounded-xl"></div>
          </div>
        </main>
      </div>
    );
  }

  if (!service || !coach) {
    return null;
  }

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: service.currency,
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(cents / 100);
  };

  const getCurrentWeekDates = () => {
    const dates = [];
    const today = new Date();
    today.setDate(today.getDate() + weekOffset * 7);
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay()); // Sunday
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      dates.push(date);
    }
    return dates;
  };

  const weekDates = getCurrentWeekDates();
  const monthYear = weekDates[3].toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="max-w-md mx-auto min-h-screen flex flex-col bg-background relative">
      {/* Top App Bar */}
      <header className="sticky top-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md shadow-sm">
        <div className="flex items-center justify-between h-14 px-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/coach/${coach.coachProfile?.slug}`}>
              <span className="material-symbols-outlined">arrow_back</span>
            </Link>
          </Button>
          <h1 className="font-headline-sm text-headline-sm text-on-surface tracking-tight">Book Session</h1>
          <div className="w-8"></div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-5 pb-32 space-y-6">
        {/* Selected Service Summary */}
        <section aria-label="Selected Service">
          <div className="inline-flex items-center gap-2.5 w-full bg-surface-container-lowest border border-outline-variant/60 rounded-full px-4 py-2.5 shadow-sm">
            <div className="w-7 h-7 rounded-full bg-primary-fixed/40 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>fitness_center</span>
            </div>
            <p className="font-label-lg text-label-lg text-on-surface truncate">
              {service.title} <span className="text-on-surface-variant mx-1">•</span> {service.durationMins} min <span className="text-on-surface-variant mx-1">•</span> <span className="text-primary">{formatCurrency(service.priceCents)}</span>
            </p>
          </div>
        </section>

        {/* Horizontal Week Date Selector */}
        <section aria-label="Select Date" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">{monthYear}</h2>
            <div className="flex items-center gap-1 text-on-surface-variant">
              <Button variant="ghost" size="icon" onClick={() => handleWeekChange(-1)} aria-label="Previous week">
                <span className="material-symbols-outlined text-[20px]">chevron_left</span>
              </Button>
              <Button variant="ghost" size="icon" onClick={() => handleWeekChange(1)} aria-label="Next week">
                <span className="material-symbols-outlined text-[20px]">chevron_right</span>
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar py-1" id="date-selector">
            {weekDates.map((date) => {
              const dateStr = date.toISOString().split('T')[0];
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === new Date().toISOString().split('T')[0];
              const hasSlots = availability?.slots.some(s => s.start.startsWith(dateStr)) ?? false;
              const isPast = date < new Date(new Date().setHours(0,0,0,0));
              
              return (
                <Button
                  key={dateStr}
                  variant={isSelected ? 'default' : 'outline'}
                  size="icon"
                  className={`date-btn flex-1 min-w-[48px] flex flex-col items-center justify-center py-3 px-2 rounded-xl transition-all duration-200 ${
                    isPast ? 'opacity-50 pointer-events-none' : ''
                  } ${isSelected ? 'bg-primary-container text-on-primary border border-primary-container shadow-sm' : 'bg-surface-container-lowest border border-outline-variant/60 text-on-surface hover:bg-surface-container-low'}`}
                  onClick={() => !isPast && handleDateChange(dateStr)}
                  disabled={isPast}
                  aria-label={date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                >
                  <span className="font-label-sm text-label-sm uppercase {isSelected ? 'text-on-primary/90' : 'text-on-surface-variant'}">
                    {date.toLocaleDateString('en-US', { weekday: 'short' })}
                  </span>
                  <span className="font-headline-sm text-headline-sm mt-1 {isSelected ? 'text-on-primary' : ''}">
                    {date.getDate()}
                  </span>
                  {isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-on-primary mt-1" />
                  )}
                  {isToday && !isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-container mt-1" />
                  )}
                </Button>
              );
            })}
          </div>
        </section>

        {/* Available Time Slots */}
        <section aria-label="Available Time Slots" className="space-y-5">
          {availability?.slots.length === 0 ? (
            <div className="text-center py-8 text-on-surface-variant">
              <span className="material-symbols-outlined text-4xl mb-3 block">event_busy</span>
              <p className="font-body-md">No available slots for this date</p>
              <p className="font-body-sm mt-1">Try selecting a different day</p>
            </div>
          ) : (
            <>
              {['Morning', 'Afternoon', 'Evening'].map((period) => {
                const periodSlots = availability!.slots.filter(slot => {
                  const hour = parseInt(slot.startTime.split(':')[0]);
                  if (period === 'Morning') return hour < 12;
                  if (period === 'Afternoon') return hour >= 12 && hour < 17;
                  return hour >= 17;
                });
                
                if (periodSlots.length === 0) return null;
                
                return (
                  <div key={period} className="space-y-3">
                    <div className="flex items-center gap-2 text-on-surface-variant">
                      <span className="material-symbols-outlined text-[18px] text-primary">
                        {period === 'Morning' ? 'wb_sunny' : period === 'Afternoon' ? 'wb_twilight' : 'nights_stay'}
                      </span>
                      <h3 className="font-label-lg text-label-lg text-on-surface">{period}</h3>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {periodSlots.map((slot) => (
                        <Button
                          key={slot.start}
                          variant={selectedSlot?.start === slot.start ? 'default' : 'outline'}
                          className={`slot-btn w-full ${selectedSlot?.start === slot.start 
                            ? 'bg-primary-fixed/25 border-2 border-primary-container text-primary' 
                            : 'bg-surface-container-lowest border border-outline-variant/70 text-on-surface hover:bg-surface-container-low'}`}
                          onClick={() => handleSlotSelect(slot)}
                        >
                          {slot.startTime}
                        </Button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </section>

        {/* Client Details Form */}
        {selectedSlot && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <section aria-label="Client Details" className="space-y-4">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Your Details</h2>
              
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="John Doe"
                  error={errors.name}
                />
                {errors.name && <p className="font-body-sm text-error">{errors.name}</p>}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="john@example.com"
                  error={errors.email}
                />
                {errors.email && <p className="font-body-sm text-error">{errors.email}</p>}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="phone">Phone (optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="+1 (555) 000-0000"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="intakeNotes">Notes for your coach (optional)</Label>
                <Textarea
                  id="intakeNotes"
                  value={formData.intakeNotes}
                  onChange={(e) => setFormData(prev => ({ ...prev, intakeNotes: e.target.value }))}
                  placeholder="Any injuries, goals, or preferences your coach should know about?"
                  rows={3}
                />
              </div>
            </section>

            {/* Booking Summary */}
            <section className="bg-surface-container-low rounded-xl p-4 space-y-3">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Booking Summary</h2>
              <div className="space-y-2 text-body-md">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">{service.title}</span>
                  <span className="text-on-surface">{formatCurrency(service.priceCents)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">
                    {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    at {selectedSlot.startTime} – {selectedSlot.endTime}
                  </span>
                  <span className="text-on-surface">{service.durationMins} min</span>
                </div>
                <div className="flex justify-between border-t border-outline-variant/30 pt-2">
                  <span className="font-label-lg text-on-surface">Total</span>
                  <span className="font-headline-sm text-primary">{formatCurrency(service.priceCents)}</span>
                </div>
              </div>
            </section>

            {/* Continue Button */}
            <Button 
              type="submit" 
              className="w-full h-12" 
              disabled={bookingLoading}
            >
              {bookingLoading ? (
                <>
                  <span className="material-symbols-outlined animate-spin">refresh</span>
                  Processing...
                </>
              ) : service.priceCents > 0 ? (
                <>
                  Continue to Payment
                  <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                </>
              ) : (
                <>
                  Confirm Booking
                  <span className="material-symbols-outlined text-[20px]">check_circle</span>
                </>
              )}
            </Button>
            
            <p className="font-body-sm text-on-surface-variant text-center">
              By booking, you agree to our <a href="/terms" className="text-primary underline">Terms</a> and <a href="/privacy" className="text-primary underline">Privacy Policy</a>.
              {coach.coachProfile?.cancellationWindowHours && (
                <> Cancellations within {coach.coachProfile.cancellationWindowHours} hours may incur fees. </>
              )}
            </p>
          </form>
        )}
      </main>

      {/* Sticky Bottom CTA Bar */}
      {selectedSlot && (
        <footer className="fixed bottom-0 left-0 right-0 z-40 md:hidden">
          <div className="max-w-md mx-auto bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant/40 px-4 py-3.5 shadow-[0_-8px_24px_-4px_rgba(15,23,42,0.08)]">
            <div className="flex items-center justify-between mb-2.5 px-1">
              <span className="font-body-sm text-body-sm text-on-surface-variant">Selected slot</span>
              <span className="font-label-md text-label-md text-on-surface">
                {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} • {selectedSlot.startTime}
              </span>
            </div>
            <Button 
              type="submit" 
              form="booking-form" 
              className="w-full h-12" 
              disabled={bookingLoading}
            >
              {service.priceCents > 0 ? 'Continue to Payment' : 'Confirm Booking'}
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </Button>
          </div>
        </footer>
      )}
    </div>
  );
}