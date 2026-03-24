import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { ReactNode } from 'react';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'AgentVault | DeFi Agent Guild on Hedera',
  description: 'Multi-agent DeFi coordination platform powered by HCS-10 on Hedera. Discover, hire, and orchestrate AI agents for yield optimization, market analysis, and risk assessment.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#09090b] text-zinc-50`}>
        {children}
      </body>
    </html>
  );
}
