import './globals.css';
import { Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import { Toaster } from 'react-hot-toast';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
});

export const metadata = {
  title: 'CloudBid Arena — Gamified Cloud Auction Platform',
  description: 'A competitive gamified auction platform where teams bid on cloud services using Cloud Credits to build the best architecture.',
  keywords: ['cloud', 'auction', 'gamification', 'AWS', 'Azure', 'GCP', 'education'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${jetbrainsMono.variable}`} data-scroll-behavior="smooth">
      <body>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: 'rgba(26, 27, 46, 0.95)',
              color: '#e8e8f0',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(20px)',
              fontFamily: 'Space Grotesk, sans-serif',
            },
          }}
        />
      </body>
    </html>
  );
}