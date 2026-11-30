import type { Metadata } from 'next';
import { JetBrains_Mono, Newsreader, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-jakarta',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-newsreader',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'ExecuSpeak | Executive English Coaching & AI Boardroom Simulator',
    template: '%s | ExecuSpeak',
  },
  description:
    'Master C-suite boardroom negotiations, eliminate Czenglish traps, and rehearse high-stakes pitches with Gemini AI coaching scorecards and spaced repetition.',
  openGraph: {
    title: 'ExecuSpeak — Corporate English Mastery for Central European Leaders',
    description:
      'Sector-specific executive briefings, live Gemini AI negotiation pushback with real-time scorecards, teleprompter studio, and SM-2 spaced repetition.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#f6f5f1] text-[#14191f] antialiased selection:bg-[#0d5c55] selection:text-white">
        {children}
      </body>
    </html>
  );
}
