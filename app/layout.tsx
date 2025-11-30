import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Circleback Demo',
  description: 'Realtime shared action document',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

