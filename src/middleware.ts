import { authMiddleware } from '@clerk/nextjs/server';

export default authMiddleware({
  publicRoutes: [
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
  ],
  ignoredRoutes: [
    '/api/webhooks/stripe',
  ],
});

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
};