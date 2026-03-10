/**
 * =============================================================================
 * 首页 — app/page.tsx（路由 /）
 * =============================================================================
 *
 * 两个区域：
 * 1. 录制并上传：录屏 → 上传 → 分享/解析（字幕、AI 摘要）
 * 2. 本地上传：选择本地视频文件 → 上传 → 分享/解析（同上）
 */

import ScreenRecorder from '@/components/ScreenRecorder';
import LocalUpload from '@/components/LocalUpload';
import HomeHeader from '@/components/HomeHeader';

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 flex flex-col items-center p-6 relative">
      <div className="z-10 w-full max-w-4xl flex flex-col items-center gap-10">
        <HomeHeader />

        {/* 两区域：录制然后上传分享解析 | 本地上传分享解析 */}
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8">
          <section className="flex flex-col items-center">
            <ScreenRecorder />
          </section>
          <section className="flex flex-col items-center">
            <LocalUpload />
          </section>
        </div>
      </div>
    </main>
  );
}
