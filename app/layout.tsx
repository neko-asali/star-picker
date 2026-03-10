/**
 * =============================================================================
 * 根布局 — app/layout.tsx
 * =============================================================================
 *
 * 【这个文件是干什么的？】
 * Next.js App Router 的「根布局」：包住整个应用的所有页面。每个页面（如 /、/dashboard、/video/xxx）
 * 都会作为 children 被塞进这里的 <body>，所以全局字体、背景、<html> 的 lang 等都在这里统一配置。
 *
 * 【为什么用 next/font？】
 * Geist / Geist_Mono 通过 next/font 加载，会生成 CSS 变量（--font-geist-sans 等），
 * 在构建时做字体优化与自托管，避免布局偏移（CLS）和额外请求 Google Font 的延迟。
 *
 * 【服务端渲染】
 * 本文件没有 'use client'，默认在服务端执行，适合放 metadata（SEO、标题、描述）。
 */

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/contexts/LanguageContext";
import SetHtmlLang from "@/components/SetHtmlLang";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** 全站默认的 SEO：标题与描述，可被各页自己的 metadata 覆盖 */
export const metadata: Metadata = {
  title: "Star Picker",
  description: "Screen recording and video sharing with AI transcripts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <LanguageProvider>
          <SetHtmlLang />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
