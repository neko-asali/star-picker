'use client';

import { useLanguage } from '@/contexts/LanguageContext';

export default function LanguageSwitch() {
  const { locale, setLocale } = useLanguage();

  return (
    <div className="flex rounded-lg overflow-hidden border border-slate-700 bg-slate-900">
      <button
        type="button"
        onClick={() => setLocale('zh')}
        className={`px-3 py-1.5 text-sm font-medium transition ${
          locale === 'zh'
            ? 'bg-blue-600 text-white'
            : 'text-slate-400 hover:text-white hover:bg-slate-800'
        }`}
        aria-pressed={locale === 'zh'}
      >
        中文
      </button>
      <button
        type="button"
        onClick={() => setLocale('en')}
        className={`px-3 py-1.5 text-sm font-medium transition ${
          locale === 'en'
            ? 'bg-blue-600 text-white'
            : 'text-slate-400 hover:text-white hover:bg-slate-800'
        }`}
        aria-pressed={locale === 'en'}
      >
        EN
      </button>
    </div>
  );
}
