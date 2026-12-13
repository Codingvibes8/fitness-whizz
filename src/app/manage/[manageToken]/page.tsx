'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/components/ui/use-toast';
import { format, parseISO } from 'date-fns';

interface ManagePageProps {
  params: Promise<{ manageToken: string }>;
}

interface BookingData {
  id: string;
  service: {
    title: string;
    durationMins: number;
    priceCents: number;
    currency: string;
    locationType: string;
    address: string | null;
    videoLink: string | null;
  };
  coach: {
    name: string;
    timezone: string;
  };
  clientName: string;
  clientEmail: string;
  clientPhone: string | null;
  intakeNotes: string | null;
  startTimeUtc: string;
  endTimeUtc: string;
  status: string;
  cancelledAt: string | null;
  cancellationReason: string | null;
  canCancel: boolean;
  canReschedule: boolean;
  cancellationWindowHours: number;
  coachId: string;
  serviceId: string;
}

export default function ManageBookingPage({ params }: ManagePageProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [booking, setBooking] = useState<BookingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<'view' | 'reschedule' | 'cancel'>('view');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<{ start: string; end: string; startTime: string; endTime: string } | null>(null);
  const [availability, setAvailability] = useState<Array<{ start: string; end: string; startTime: string; endTime: string }>>([]);
  const [cancelling, setCancelling] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  useEffect(() => {
    if (selectedDate && action === 'reschedule') {
      fetchAvailability(selectedDate);
    }
  }, [selectedDate, action]);

  useEffect(() => {
    async function fetchBooking() {
      try {
        const { manageToken } = await params;
        const res = await fetch(`/api/bookings/${manageToken}`);
        if (!res.ok) {
          if (res.status === 404) {
            toast({ title: 'Not Found', description: 'Booking not found', variant: 'destructive' });
            router.push('/');
            return;
          }
          throw new Error('Failed to fetch booking');
        }
        const data = await res.json();
        setBooking(data);
        
        // Set default date for rescheduling
        if (data.startTimeUtc) {
          setSelectedDate(new Date(data.startTimeUtc).toISOString().split('T')[0]);
        }
      } catch (error) {
        toast({ title: 'Error', description: 'Failed to load booking', variant: 'destructive' });
        router.push('/');
      } finally {
        setLoading(false);
      }
    }
    fetchBooking();
  }, [params, router, toast]);

  const fetchAvailability = async (dateStr: string) => {
    if (!booking) return;
    
    try {
      const res = await fetch(
        `/api/availability?coachId=${booking.coachId}&serviceId=${booking.serviceId}&date=${dateStr}`
      );
      if (res.ok) {
        const data = await res.json();
        setAvailability(data.slots || []);
      }
    } catch (error) {
      console.error('Failed to fetch availability:', error);
    }
  };

  const handleCancel = async () => {
    if (!booking || cancelling) return;
    
    setCancelling(true);
    try {
      const res = await fetch(`/api/bookings/${(await params).manageToken}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cancel',
          cancellationReason: cancelReason,
        }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Cancellation failed');
      }
      
      toast({ 
        title: 'Cancelled', 
        description: 'Your booking has been cancelled' + (data.refunded ? '. A refund has been processed.' : ''),
        variant: 'success' 
      });
      
      // Refresh booking data
      const refreshed = await fetch(`/api/bookings/${(await params).manageToken}`).then(r => r.json());
      setBooking(refreshed);
      setAction('view');
    } catch (error) {
      toast({ 
        title: 'Error', 
        description: error instanceof Error ? error.message : 'Cancellation failed', 
        variant: 'destructive' 
      });
    } finally {
      setCancelling(false);
    }
  };

  const handleReschedule = async () => {
    if (!booking || !selectedSlot || rescheduling) return;
    
    setRescheduling(true);
    try {
      const newStartTimeUtc = new Date(`${selectedDate}T${selectedSlot.startTime}:00`);
      
      const res = await fetch(`/api/bookings/${(await params).manageToken}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reschedule',
          newStartTimeUtc: newStartTimeUtc.toISOString(),
        }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Rescheduling failed');
      }
      
      toast({ 
        title: 'Rescheduled', 
        description: 'Your booking has been rescheduled successfully',
        variant: 'success' 
      });
      
      // Refresh booking data
      const refreshed = await fetch(`/api/bookings/${(await params).manageToken}`).then(r => r.json());
      setBooking(refreshed);
      setAction('view');
    } catch (error) {
      toast({ 
        title: 'Error', 
        description: error instanceof Error ? error.message : 'Rescheduling failed', 
        variant: 'destructive' 
      });
    } finally {
      setRescheduling(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONFIRMED': return <Badge variant="success">Confirmed</Badge>;
      case 'PENDING': return <Badge variant="secondary">Pending</Badge>;
      case 'CANCELLED': return <Badge variant="destructive">Cancelled</Badge>;
      case 'COMPLETED': return <Badge variant="outline">Completed</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatCurrency = (cents: number, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(cents / 100);
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto min-h-screen flex flex-col bg-background">
        <header className="sticky top-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md shadow-sm">
          <div className="flex items-center justify-between h-14 px-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/">
                <span className="material-symbols-outlined">arrow_back</span>
              </Link>
            </Button>
            <h1 className="font-headline-sm text-headline-sm text-on-surface">Manage Booking</h1>
            <div className="w-8"></div>
          </div>
        </header>
        <main className="flex-1 px-4 pt-5 space-y-6">
          <div className="animate-pulse space-y-6">
            <div className="h-24 bg-surface-container-low rounded-xl"></div>
            <div className="h-20 bg-surface-container-low rounded-xl"></div>
          </div>
        </main>
      </div>
    );
  }

  if (!booking) return null;

  const startTime = parseISO(booking.startTimeUtc);
  const endTime = parseISO(booking.endTimeUtc);
  const isCancelled = booking.status === 'CANCELLED';

  return (
    <div className="max-w-md mx-auto min-h-screen flex flex-col bg-background">
      {/* Top App Bar */}
      <header className="sticky top-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md shadow-sm">
        <div className="flex items-center justify-between h-14 px-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/">
              <span className="material-symbols-outlined">arrow_back</span>
            </Link>
          </Button>
          <h1 className="font-headline-sm text-headline-sm text-on-surface tracking-tight">Manage Booking</h1>
          <div className="w-8"></div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-5 pb-24 space-y-6">
        {/* Booking Status Card */}
        <Card className={isCancelled ? 'opacity-70' : ''}>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar className="w-12 h-12">
                  <AvatarFallback>{booking.coach.name?.split(' ').map(n => n[0]).join('') || 'C'}</AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="font-headline-sm">{booking.service.title}</CardTitle>
                  <p className="font-body-sm text-on-surface-variant">with {booking.coach.name}</p>
                </div>
              </div>
              {getStatusBadge(booking.status)}
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-4">
            {/* Date & Time */}
            <div className="flex items-center gap-4 bg-surface-container-low rounded-lg px-3 py-2.5">
              <div className="flex items-center gap-2 text-on-surface">
                <span className="material-symbols-outlined text-primary text-[18px]">calendar_today</span>
                <span className="font-label-md text-label-md tabular-nums">
                  {format(startTime, 'EEEE, MMMM d, yyyy')}
                </span>
              </div>
              <div className="w-px h-4 bg-outline-variant"></div>
              <div className="flex items-center gap-2 text-on-surface">
                <span className="material-symbols-outlined text-primary text-[18px]">schedule</span>
                <span className="font-label-md text-label-md tabular-nums">
                  {format(startTime, 'h:mm a')} – {format(endTime, 'h:mm a')} ({booking.coach.timezone})
                </span>
              </div>
            </div>

            {/* Location */}
            <div className="flex items-center gap-3 p-3 bg-surface-container-low rounded-lg">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                booking.service.locationType === 'ONLINE' ? 'bg-secondary-container/20 text-secondary' :
                'bg-primary-container/20 text-primary'
              }`}>
                <span className="material-symbols-outlined text-[20px]">
                  {booking.service.locationType === 'ONLINE' ? 'videocam' : 'location_on'}
                </span>
              </div>
              <div>
                <p className="font-label-sm text-on-surface-variant">
                  {booking.service.locationType === 'ONLINE' ? 'Virtual Session' : 'In-Person'}
                </p>
                <p className="font-body-sm text-on-surface truncate">
                  {booking.service.locationType === 'ONLINE' 
                    ? booking.service.videoLink || 'Video link will be provided'
                    : booking.service.address || 'Address will be provided'}
                </p>
              </div>
            </div>

            {/* Price */}
            <div className="flex justify-between border-t border-outline-variant/30 pt-3">
              <span className="font-label-lg text-on-surface">Total</span>
              <span className="font-headline-sm text-primary">
                {booking.service.priceCents === 0 ? 'Free' : formatCurrency(booking.service.priceCents, booking.service.currency)}
              </span>
            </div>

            {/* Client Info */}
            <div className="border-t border-outline-variant/30 pt-3 space-y-2">
              <p className="font-label-sm text-on-surface-variant">Booked by</p>
              <div className="space-y-1">
                <p className="font-body-md text-on-surface">{booking.clientName}</p>
                <p className="font-body-sm text-on-surface-variant">{booking.clientEmail}</p>
                {booking.clientPhone && (
                  <p className="font-body-sm text-on-surface-variant">{booking.clientPhone}</p>
                )}
              </div>
              {booking.intakeNotes && (
                <div className="pt-2 border-t border-outline-variant/30">
                  <p className="font-label-sm text-on-surface-variant">Notes</p>
                  <p className="font-body-sm text-on-surface">{booking.intakeNotes}</p>
                </div>
              )}
            </div>

            {/* Cancellation Info */}
            {booking.cancelledAt && (
              <div className="bg-error-container/20 border border-error/20 rounded-lg p-3">
                <p className="font-label-sm text-error">Cancelled</p>
                <p className="font-body-sm text-on-surface-variant">
                  {format(parseISO(booking.cancelledAt), 'MMM d, yyyy \'at\' h:mm a')}
                </p>
                {booking.cancellationReason && (
                  <p className="font-body-sm text-on-surface mt-1">{booking.cancellationReason}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        {!isCancelled && (booking.canCancel || booking.canReschedule) && (
          <div className="space-y-3">
            {action === 'view' && (
              <div className="flex gap-3">
                {booking.canReschedule && (
                  <Button variant="outline" className="flex-1" onClick={() => setAction('reschedule')}>
                    <span className="material-symbols-outlined text-[18px]">event_repeat</span>
                    Reschedule
                  </Button>
                )}
                {booking.canCancel && (
                  <Button variant="destructive" className="flex-1" onClick={() => setAction('cancel')}>
                    <span className="material-symbols-outlined text-[18px]">cancel</span>
                    Cancel
                  </Button>
                )}
              </div>
            )}

            {/* Reschedule Form */}
            {action === 'reschedule' && (
              <Card>
                <CardHeader>
                  <CardTitle>Select New Time</CardTitle>
                  <p className="font-body-sm text-on-surface-variant">
                    Available slots will load after selecting a date
                  </p>
                </CardHeader>
                <CardContent className="pt-0 space-y-4">
                  <div>
                    <label className="font-label-md text-label-md text-on-surface block mb-2">
                      Date
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full h-12 rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                  
                  {availability.length > 0 && (
                    <div>
                      <label className="font-label-md text-label-md text-on-surface block mb-2">
                        Time
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {availability.map((slot) => (
                          <Button
                            key={slot.start}
                            variant={selectedSlot?.start === slot.start ? 'default' : 'outline'}
                            className="slot-btn w-full"
                            onClick={() => setSelectedSlot(slot)}
                          >
                            {slot.startTime}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {availability.length === 0 && selectedDate && (
                    <p className="text-center text-on-surface-variant py-4">
                      No available slots for this date
                    </p>
                  )}

                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1" onClick={() => setAction('view')}>
                      Back
                    </Button>
                    <Button 
                      className="flex-1" 
                      onClick={handleReschedule} 
                      disabled={!selectedSlot || rescheduling}
                    >
                      {rescheduling ? 'Saving...' : 'Confirm Reschedule'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Cancel Form */}
            {action === 'cancel' && (
              <Card className="border-error/20">
                <CardHeader>
                  <CardTitle className="text-error">Cancel Booking</CardTitle>
                  <p className="font-body-sm text-on-surface-variant">
                    This action cannot be undone. {booking.canCancel ? 
                    `Cancelling more than ${booking.cancellationWindowHours} hours before the session qualifies for a full refund.` :
                    `This cancellation is within ${booking.cancellationWindowHours} hours of the session and may not be eligible for a refund.`}
                  </p>
                </CardHeader>
                <CardContent className="pt-0 space-y-4">
                  <div>
                    <label className="font-label-md text-label-md text-on-surface block mb-2">
                      Reason (optional)
                    </label>
                    <textarea
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Why are you cancelling?"
                      rows={3}
                      className="w-full h-24 rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                  
                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1" onClick={() => setAction('view')}>
                      Keep Booking
                    </Button>
                    <Button 
                      variant="destructive" 
                      className="flex-1" 
                      onClick={handleCancel} 
                      disabled={cancelling}
                    >
                      {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Add to Calendar */}
        {!isCancelled && booking.status === 'CONFIRMED' && (
          <Card>
            <CardContent className="pt-0">
              <Button 
                variant="outline" 
                className="w-full"
                asChild
              >
                <a 
                  href={`/api/bookings/${(await params).manageToken}/ics`}
                  download
                >
                  <span className="material-symbols-outlined text-[18px]">event_note</span>
                  Add to Calendar (.ics)
                </a>
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}