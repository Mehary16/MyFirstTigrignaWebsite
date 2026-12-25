import Link from 'next/link';
import type { ReactNode } from 'react';

type SiteHeaderProps = {
  nav: ReactNode;
};

export default function SiteHeader({ nav }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-50 mb-8 rounded-[2rem] border border-amber-100/80 bg-white/90 px-5 py-4 shadow-card-lg backdrop-blur">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="min-w-0 flex-1 hover:opacity-90">
          <p className="font-ethiopic text-lg font-medium uppercase tracking-[0.2em] text-amber-800">
            ትምህርቲ ቋንቋ ትግርኛ ፍረ ጥበብ
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Tigrigna Learning Portal</h1>
          <p className="mt-1 max-w-xl text-sm text-slate-600">
            A bilingual space for lessons, reading materials, and homework submissions.
          </p>
        </Link>
        <div className="shrink-0">{nav}</div>
      </div>
    </header>
  );
}