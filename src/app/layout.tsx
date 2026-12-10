import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Intro, INTRO_SCRIPT } from '@/components/motion/Intro';
import { PageTransitions } from '@/components/motion/PageTransitions';
import './globals.css';
import '@/components/motion/motion.css';

export const metadata: Metadata = {
  title: 'replenish — the least protein per ml on the market',
  description: 'A fictional protein shake with nothing in it. A portfolio project by nish: nothing is sold, everything is free.',
};

export const viewport: Viewport = {
  themeColor: '#0B7C74',
};

// suppressHydrationWarning: the intro script marks <html> before React starts, which is expected.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      </head>
      <body>
        {children}
        <PageTransitions />
        <Intro />
      </body>
    </html>
  );
}
