/**
 * =============================================================================
 * Next.js 配置 — next.config.ts
 * =============================================================================
 *
 * 【这个文件是干什么的？】
 * Next.js 的构建与运行配置。当前只配置了 images：允许从 image.mux.com 拉取远程图片，
 * 供 <Image> 组件显示 Mux 缩略图/动图时通过校验（否则会报不允许的 host 错误）。
 *
 * 【remotePatterns】
 * 必须与 components/VideoThumbnail 里使用的 Mux 图片域名一致；若后续用其他 CDN 域名，
 * 需在此追加 protocol + hostname。
 */

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'image.mux.com',
      },
    ],
  },
};

export default nextConfig;
