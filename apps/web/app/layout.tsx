import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { ThemeToggle } from '@/components/ThemeToggle';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.divd.app'),
  title: { default: 'DivD: DRIP calculator for weekly dividend ETFs', template: '%s · DivD' },
  description:
    'See how high-yield weekly and monthly dividend ETFs compound with dividend reinvestment, including NAV erosion.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon.svg', apple: '/icons/icon.svg' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#07090d' },
    { media: '(prefers-color-scheme: light)', color: '#f7f8fa' },
  ],
};

// Dark by default; a saved choice wins. Runs before paint to avoid a flash.
const themeScript = `try{var t=localStorage.getItem('divd-theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <Script id="theme" strategy="beforeInteractive">{themeScript}</Script>
        <header className="sticky top-0 z-30 border-b border-border/60 bg-bg/80 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
            <a href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent text-sm font-bold text-bg">D</span>
              DivD
            </a>
            <nav className="flex items-center gap-1 text-sm text-muted">
              <a href="/#calculator" className="rounded-md px-3 py-1.5 hover:text-text">Calculator</a>
              <a href="/etf" className="rounded-md px-3 py-1.5 hover:text-text">ETFs</a>
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-10 text-xs leading-relaxed text-muted">
          Projections are estimates based on the assumptions you choose. Past performance does not predict future
          results. DivD is not investment, tax or legal advice.
        </footer>
      </body>
    </html>
  );
}
