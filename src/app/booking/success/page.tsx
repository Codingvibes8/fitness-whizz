'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';

export default function BookingSuccessPage() {
  return (
    <Suspense fallback={
      <div className="max-w-md mx-auto min-h-screen flex flex-col bg-background items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-container border-t-transparent"></div>
        <p className="font-body-md text-on-surface-variant mt-4">Verifying your booking...</p>
      </div>
    }>
      <BookingSuccessContent />
    </Suspense>
  );
}

function BookingSuccessContent() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (sessionId) {
      // Verify the booking was completed
      fetch(`/api/bookings/verify?session_id=${sessionId}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setVerified(true);
            toast({ title: 'Booking Confirmed!', description: 'Your session has been booked successfully.', variant: 'success' });
          } else {
            toast({ title: 'Payment Pending', description: 'Your payment is being processed. Check your email for confirmation.', variant: 'default' });
          }
        })
        .catch(() => {
          toast({ title: 'Booking Submitted', description: 'Check your email for confirmation.', variant: 'default' });
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [searchParams, toast]);

  if (loading) {
    return (
      <div className="max-w-md mx-auto min-h-screen flex flex-col bg-background items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-container border-t-transparent"></div>
        <p className="font-body-md text-on-surface-variant mt-4">Verifying your booking...</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md shadow-sm">
        <div className="flex items-center justify-between h-14 px-4">
          <div className="w-8"></div>
          <h1 className="font-headline-sm text-headline-sm text-on-surface tracking-tight">Booking Status</h1>
          <div className="w-8"></div>
        </div>
      </header>

      <main className="flex-1 px-4 pt-12 space-y-6 flex items-center justify-center">
        <Card className="w-full text-center">
          <CardContent className="py-12 px-6">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${
              verified ? 'bg-primary-container/20 text-primary' : 'bg-secondary-container/20 text-secondary'
            }`}>
              <span className="material-symbols-outlined text-[40px]">
                {verified ? 'check_circle' : 'hourglass_empty'}
              </span>
            </div>
            
            <h2 className="font-headline-lg text-on-surface mb-2">
              {verified ? 'Booking Confirmed!' : 'Payment Processing'}
            </h2>
            
            <p className="font-body-md text-on-surface-variant mb-8">
              {verified 
                ? 'Your session has been booked successfully. You\'ll receive a confirmation email with calendar invite shortly.'
                : 'Your payment is being processed. You\'ll receive a confirmation email once it\'s complete.'
              }
            </p>

            <div className="space-y-3">
              <Button asChild className="w-full">
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
              <Button variant="outline" asChild className="w-full">
                <Link href="/coaches">Browse More Coaches</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}