import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/layout/Providers';
import { Sidebar }   from '@/components/layout/Sidebar';
import { SplashScreen } from '@/components/layout/SplashScreen';
import { ToastHost }    from '@/components/ui/Toast';

export const metadata: Metadata = {
  title: 'AniRealm | Ultimate Experience',
  description: 'Explore the ultimate anime and manga experience at AniRealm.',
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
          {/* Ambient background layers */}
          <div className="fixed inset-0 -z-20 bg-[radial-gradient(circle_at_15%_15%,#2d244d_0%,#050505_60%)]" aria-hidden />
          <div className="fixed inset-0 -z-10 opacity-[0.02] bg-[url('/noise.svg')] pointer-events-none" aria-hidden />

          <SplashScreen />

          {/* Shell */}
          <Sidebar />
          <div className="ml-0 md:ml-20 w-full md:w-[calc(100%-80px)] px-[4%] md:px-[5%] py-10 pb-36 md:pb-10">
            {children}
          </div>

          {/* Global overlays */}
          <ToastHost />
        </Providers>
      </body>
    </html>
  );
}
