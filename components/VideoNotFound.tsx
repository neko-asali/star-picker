'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function VideoNotFound() {
  const { t } = useLanguage();

  return (
    <main className="min-h-screen bg-slate-950 p-6 md:p-12 text-slate-200 flex flex-col items-center justify-center">
      <p className="text-slate-400 mb-4">{t.video.videoNotFound}</p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-blue-400 hover:text-white transition text-sm font-medium py-2 px-3 rounded-lg hover:bg-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        {t.video.backHome}
      </Link>
    </main>
  );
}
