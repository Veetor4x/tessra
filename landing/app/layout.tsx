import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'tessra · forward the email. keep the money.',
  description:
    'Tessra stops supplier bank-detail-change fraud inside Jira Service Management: catch, check, call, approve, prove.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
