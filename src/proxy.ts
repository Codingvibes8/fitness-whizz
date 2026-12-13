import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isPublicRoute = createRouteMatcher([
  '/',
  '/coach/(.*)',
  '/book/(.*)',
  '/manage/(.*)',
  '/api/availability',
  '/api/services/(.*)',
  '/api/coach/(.*)',
  '/api/bookings',
  '/api/webhooks/stripe',
  '/api/bookings/(.*)/ics',
  '/sign-in',
  '/sign-up',
]);

export default clerkMiddleware(async (auth, request) => {
  if (!isPublicRoute(request)) {
    await auth.protect();
  }
});

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
};