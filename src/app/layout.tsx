import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { preload } from 'react-dom';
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

// The fonts every page shows straight away (body text, headings, the logo, the ticker). Asking for them up front
// means the browser starts downloading them immediately, instead of only after it has read the stylesheet.
const EARLY_FONTS = ['BricolageGrotesque-400_800-normal', 'Caprasimo-400-normal', 'DarumadropOne-400-normal', 'DMMono-400-normal'];

// suppressHydrationWarning: the intro script marks <html> before React starts, which is expected.
export default function RootLayout({ children }: { children: ReactNode }) {
  EARLY_FONTS.forEach((f) => preload(`/fonts/${f}.woff2`, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' }));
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
