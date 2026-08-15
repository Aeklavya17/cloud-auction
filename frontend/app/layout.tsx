import './globals.css';
import { JetBrains_Mono, Press_Start_2P, Space_Grotesk } from 'next/font/google';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from '@/context/ThemeContext';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const pressStart2P = Press_Start_2P({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-press',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space',
  display: 'swap',
});

export const metadata = {
  title: 'CloudBid Arena — Gamified Cloud Architecture Auction',
  description: 'A competitive architecture bidding platform where teams bid on cloud services using Cloud Credits to design resilient architectures.',
  keywords: ['cloud', 'auction', 'AWS', 'Azure', 'GCP', 'gamification', 'architecture'],
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${jetbrainsMono.variable} ${pressStart2P.variable} ${spaceGrotesk.variable}`}
      data-theme="claude"
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-primary)',
                boxShadow: 'var(--card-shadow-lg)',
                borderRadius: 'var(--card-radius)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.85rem',
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}