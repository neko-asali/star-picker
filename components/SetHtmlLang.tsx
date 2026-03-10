'use client';

import { useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

/** 根据当前语言设置 <html lang="">，便于读屏与 SEO */
export default function SetHtmlLang() {
  const { locale } = useLanguage();

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
  }, [locale]);

  return null;
}
