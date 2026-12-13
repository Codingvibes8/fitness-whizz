'use client';

import { SignUp } from '@clerk/nextjs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function SignUpPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="font-headline-lg">Create Account</CardTitle>
          <p className="font-body-md text-on-surface-variant mt-2">Join FitnessWhizz to book or manage sessions</p>
        </CardHeader>
        <CardContent>
          <SignUp
            appearance={{
              elements: {
                formButtonPrimary: 'btn-primary w-full',
                card: 'bg-transparent shadow-none border-0',
                headerTitle: 'font-headline-lg text-on-surface',
                headerSubtitle: 'font-body-md text-on-surface-variant',
              },
            }}
            routing="path"
            path="/sign-up"
            signInUrl="/sign-in"
          />
        </CardContent>
      </Card>
    </div>
  );
}