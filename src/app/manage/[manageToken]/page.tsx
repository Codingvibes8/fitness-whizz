import { Suspense } from 'react';
import ManageBookingClient from './manage-client';

export default function ManageBookingPage({
  params,
}: {
  params: Promise<{ manageToken: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background p-6 text-center">Loading booking details...</div>}>
      <ManageBookingClient params={params} />
    </Suspense>
  );
}
