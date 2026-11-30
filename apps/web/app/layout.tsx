import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/newsreader/opsz.css';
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
    { media: '(prefers-color-scheme: light)', color: '#fbfbfa' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1114' },
  ],
};

// Light by default; a saved choice wins. Runs before paint to avoid a flash.
const themeScript = `try{var t=localStorage.getItem('divd-theme');document.documentElement.dataset.theme=t==='dark'?'dark':'light'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <body className="min-h-dvh">
        <Script id="theme" strategy="beforeInteractive">{themeScript}</Script>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
          Skip to content
        </a>
        <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur-sm">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
            <a href="/" className="font-display text-[1.375rem] leading-none" aria-label="DivD home">
              DivD
            </a>
            <nav aria-label="Main" className="flex items-center gap-1 text-sm">
              <a href="/#calculator" className="rounded-md px-3 py-2 text-muted transition-colors hover:text-text">Calculator</a>
              <a href="/etf" className="rounded-md px-3 py-2 text-muted transition-colors hover:text-text">Funds</a>
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="mx-auto mt-20 max-w-6xl border-t border-border px-4 py-10 sm:px-6">
          <p className="max-w-prose text-sm text-muted">
            Projections are estimates based on the assumptions you choose. Past performance does not predict future
            results. DivD is not investment, tax or legal advice.
          </p>
        </footer>
      </body>
    </html>
  );
}
