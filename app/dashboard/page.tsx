/**
 * =============================================================================
 * 仪表盘 / 我的录制 — app/dashboard/page.tsx（路由 /dashboard）
 * =============================================================================
 *
 * 【这个页面是干什么的？】
 * 用户「已录制视频」的列表页：从 Mux 拉取当前账户下的视频资产，以卡片形式展示缩略图、
 * 创建日期，点击卡片进入对应播放页。无视频时引导用户去首页录第一条。
 *
 * 【为什么写 force-dynamic？】
 * 默认情况下 Next.js 会缓存页面。这里必须每次访问都重新向 Mux 请求最新列表（用户刚传完
 * 视频回来要立刻看到），所以用 export const dynamic = 'force-dynamic' 关闭静态/缓存，
 * 保证数据实时。
 *
 * 【生产环境注意】
 * 当前 listVideos() 直接拉 Mux 全账户资产；上线后应用自己的数据库存「用户 ↔ Asset ID」，
 * 只查当前登录用户的视频，见 NOTE 全局 S3。
 */

import { listVideos } from '@/app/actions';
import DashboardHeader from '@/components/DashboardHeader';
import DashboardContent from '@/components/DashboardContent';

/** 强制本页每次请求都服务端重新渲染，不用静态缓存 */
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const videos = await listVideos();

  return (
    <main className="min-h-screen bg-slate-950 p-6 md:p-12 text-slate-200">
      <div className="max-w-6xl mx-auto">
        <DashboardHeader />
        <DashboardContent videos={videos} />
      </div>
    </main>
  );
}
