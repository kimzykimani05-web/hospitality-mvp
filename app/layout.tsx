import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Host Dashboard',
  description: 'Manage rooms, leads, availability, and notifications'
};

const links = [
  { href: '/', label: 'Overview' },
  { href: '/rooms', label: 'Rooms' },
  { href: '/leads', label: 'Leads' },
  { href: '/availability', label: 'Availability' },
  { href: '/sync', label: 'Sync' },
  { href: '/notifications', label: 'Notifications' }
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <Link href="/" className="text-base font-bold text-slate-950 sm:text-lg">
              Host Dashboard
            </Link>
            <div className="flex flex-wrap gap-2">
              {links.map(link => (
                <Link key={link.href} href={link.href} className="rounded-full bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200">
                  {link.label}
                </Link>
              ))}
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-3 py-4 sm:px-6 sm:py-6">{children}</main>
      </body>
    </html>
  );
}
