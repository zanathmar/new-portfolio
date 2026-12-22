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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Teko:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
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
