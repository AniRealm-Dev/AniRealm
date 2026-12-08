import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/layout/Providers';
import { Sidebar }   from '@/components/layout/Sidebar';
import { SplashScreen } from '@/components/layout/SplashScreen';
import { ToastHost }    from '@/components/ui/Toast';

export const metadata: Metadata = {
  title: 'AniRealm | Anime, Manga & Novel Discovery',
  description: 'Discover anime, manga, and novels and build your personal collection on AniRealm.',
  openGraph: { title: 'AniRealm', description: 'Anime & Manga. Elevated.' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="font-outfit">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"
          crossOrigin="anonymous"
        />
      </head>
      <body className="bg-bg-deep text-white overflow-x-hidden">
        <Providers>
          <SplashScreen />
          {/* Ambient background layers */}
          <div className="fixed inset-0 -z-20 bg-[radial-gradient(ellipse_at_18%_10%,rgba(120,120,130,0.13),transparent_34%),linear-gradient(145deg,#171719_0%,#09090b_52%,#050506_100%)]" aria-hidden />
          <div className="fixed inset-0 -z-10 opacity-[0.018] bg-[url('/noise.svg')] pointer-events-none" aria-hidden />

          {/* Shell */}
          <Sidebar />
          <a href="#main-content" className="sr-only fixed left-4 top-4 z-[2000] rounded-lg bg-violet-500 px-4 py-3 font-semibold text-white focus:not-sr-only focus:outline-none focus:ring-2 focus:ring-white">Skip to content</a>
          <main id="main-content" tabIndex={-1} className="site-main min-h-screen px-4 pb-28 pt-5 outline-none sm:px-6 sm:pt-7 lg:px-8 lg:pb-10 2xl:px-10">
            {children}
          </main>

          {/* Global overlays */}
          <ToastHost />
        </Providers>
      </body>
    </html>
  );
}
