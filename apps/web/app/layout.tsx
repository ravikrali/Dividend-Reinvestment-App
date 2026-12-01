import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import '@fontsource-variable/manrope';
import { ThemeToggle } from '@/components/ThemeToggle';
import { UserMenu } from '@/components/UserMenu';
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
    { media: '(prefers-color-scheme: light)', color: '#edf5f2' },
    { media: '(prefers-color-scheme: dark)', color: '#0d1719' },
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
        <header className="sticky top-0 z-30 bg-bg/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <a href="/" className="flex items-center gap-2 text-[1.25rem] font-extrabold tracking-tight" aria-label="DivD home">
              <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-accent text-[0.95rem] text-[var(--on-accent)]">D</span>
              DivD
            </a>
            <nav aria-label="Main" className="flex items-center gap-1 text-sm font-semibold">
              <a href="/#calculator" className="hidden rounded-full px-3 py-2 text-muted transition-colors hover:text-text sm:block">Calculator</a>
              <a href="/etf" className="rounded-full px-3 py-2 text-muted transition-colors hover:text-text">Funds</a>
              <a href="/pricing" className="rounded-full px-3 py-2 text-muted transition-colors hover:text-text">Pricing</a>
              <ThemeToggle />
              <UserMenu />
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="mx-auto mt-24 max-w-6xl px-4 pb-12 sm:px-6">
          <div className="flex flex-col gap-6 border-t border-border pt-8 sm:flex-row sm:items-start sm:justify-between">
            <p className="max-w-prose text-sm text-muted">
              <strong className="font-semibold text-text">Not investment advice.</strong> Projections are estimates based on
              the assumptions you choose. Past performance does not predict future results. DivD is for US investors and is
              not investment, tax or legal advice.
            </p>
            <p className="text-sm text-muted">© {new Date().getFullYear()} DivD</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
