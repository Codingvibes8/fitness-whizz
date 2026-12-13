import type { Metadata, Viewport } from 'next';
import { Lexend, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';

const lexend = Lexend({
  subsets: ['latin'],
  variable: '--font-lexend',
  weight: ['400', '500', '600', '700'],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta-sans',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'FitnessWhizz - Book Fitness Sessions with Top Coaches',
  description: 'Find and book personalized training sessions with certified fitness coaches. In-person and virtual options available.',
  keywords: ['fitness', 'personal training', 'coaching', 'booking', 'workout', 'health'],
  authors: [{ name: 'FitnessWhizz' }],
  creator: 'FitnessWhizz',
  publisher: 'FitnessWhizz',
  robots: 'index, follow',
  openGraph: {
    title: 'FitnessWhizz - Book Fitness Sessions with Top Coaches',
    description: 'Find and book personalized training sessions with certified fitness coaches.',
    type: 'website',
    locale: 'en_US',
    siteName: 'FitnessWhizz',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FitnessWhizz - Book Fitness Sessions',
    description: 'Find and book personalized training sessions with certified fitness coaches.',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f9fb' },
    { media: '(prefers-color-scheme: dark)', color: '#2d3133' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${lexend.variable} ${plusJakartaSans.variable} h-full antialiased`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1" rel="stylesheet" />
      </head>
      <body className="min-h-full flex flex-col bg-background text-on-background font-body-md">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}