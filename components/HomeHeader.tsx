'use client';

import Link from 'next/link';
import { LayoutGrid, Video } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import LanguageSwitch from './LanguageSwitch';

export default function HomeHeader() {
  const { t } = useLanguage();

  return (
    <>
      <div className="absolute top-6 right-6 z-20 flex items-center gap-3">
        <LanguageSwitch />
        <Link
          href="/dashboard"
          className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 rounded-full transition-all text-sm font-medium group"
        >
          <LayoutGrid className="w-4 h-4 group-hover:text-white transition" />
          <span className="hidden sm:inline">{t.home.myRecordings}</span>
        </Link>
      </div>
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-emerald-500 shadow-lg shadow-blue-900/20 mb-2">
          <Video className="w-6 h-6 text-white" />
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
          {t.appName}
        </h1>
        <p className="text-slate-400 text-sm md:text-base">{t.intro}</p>
      </div>
    </>
  );
}
