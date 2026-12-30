import './globals.css';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import SmoothScroll from '../components/SmoothScroll';
import TransitionProvider from '../components/transition/TransitionProvider';

const title = 'Zanathmar | Software Developer';
const description = 'Explore Izzan’s software projects, internships and volunteer work teaching web development in Jakarta, Indonesia.';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.zanathmar.space'),
  title,
  description,
  openGraph: { title, description, siteName: 'Zanathmar', type: 'website' },
  twitter: { card: 'summary_large_image', title, description, images: ['/opengraph-image'] },
  icons: {
    icon: '/monologo.svg',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Each document needs the fresh script nonce supplied by proxy.ts.
  await connection();
  return (
    <html lang="en" data-scroll-behavior="smooth" className="motion-safe:scroll-smooth">
      <head>
        <link rel="preload" href="/fonts/plus-jakarta-sans-v12.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <SmoothScroll />
        <TransitionProvider>
          {children}
        </TransitionProvider>
      </body>
    </html>
  );
}
