/**
 * =============================================================================
 * 视频缩略图（含悬停动图）— VideoThumbnail.tsx
 * =============================================================================
 *
 * 【这个组件是干什么的？】
 * 在仪表盘列表里展示每个视频的封面：默认显示 Mux 图片 CDN 的首帧图（thumbnail.jpg?time=0），
 * 鼠标悬停时切换到 Mux 生成的短动图（animated.gif），类似 Loom 的悬浮预览效果。
 *
 * 【为什么 unoptimized？】
 * Mux 返回的图已是优化过的 WebP/AVIF 等，若再经 Next.js Image 的默认优化可能重复处理导致
 * 报错或卡顿，所以这里必须设置 unoptimized。同时 next.config 里要配置 images.remotePatterns
 * 允许 image.mux.com。
 *
 * 【错误态】
 * 若 Mux 尚未生成缩略图或网络失败，onError 时显示「No preview」占位。
 */

'use client';

import { useState } from 'react';
import Image from 'next/image';

interface VideoThumbnailProps {
  playbackId: string;
  /** 可选：无障碍与 SEO 用，如「第 x 个录制的封面」（VT-U1） */
  alt?: string;
}

export default function VideoThumbnail({ playbackId, alt = '视频封面' }: VideoThumbnailProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [hasError, setHasError] = useState(false);

  const posterUrl = `https://image.mux.com/${playbackId}/thumbnail.jpg?time=0`;
  const gifUrl = `https://image.mux.com/${playbackId}/animated.gif?width=320`;

  if (hasError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-800 text-slate-500 text-sm">
        No preview
      </div>
    );
  }

  return (
    <div
      className="w-full h-full relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Image
        src={isHovered ? gifUrl : posterUrl}
        alt={alt}
        fill
        unoptimized
        onError={() => setHasError(true)}
        className={`object-cover transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-90'}`}
      />
    </div>
  );
}
