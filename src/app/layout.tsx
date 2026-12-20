import type { Metadata, Viewport } from 'next';
import './globals.css';
import './tokens.css';

export const metadata: Metadata = {
  title: 'Echoes of Eternity — The Shattered Realms',
  description:
    'A competitive high-fantasy card game of Sovereigns, Essence and Echoes. Five domains, five Ascendant Powers, one shattered world.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#070605',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
