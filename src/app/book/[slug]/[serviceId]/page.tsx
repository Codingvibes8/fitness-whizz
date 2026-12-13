import { Suspense } from 'react';
import BookingClient from './booking-client';

export default function BookingPage({
  params,
}: {
  params: Promise<{ slug: string; serviceId: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background p-6 text-center">Loading booking details...</div>}>
      <BookingClient params={params} />
    </Suspense>
  );
}
