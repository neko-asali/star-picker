'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import LanguageSwitch from './LanguageSwitch';

export default function DashboardHeader() {
  const { t } = useLanguage();

  return (
    <div className="flex justify-between items-center mb-8">
      <h1 className="text-3xl font-bold text-white">{t.dashboard.title}</h1>
      <div className="flex items-center gap-3">
        <LanguageSwitch />
        <Link
          href="/"
          className="flex items-center gap-2 text-blue-400 hover:text-white transition text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> {t.dashboard.backToRecorder}
        </Link>
      </div>
    </div>
  );
}
