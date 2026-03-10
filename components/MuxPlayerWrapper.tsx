/**
 * =============================================================================
 * Mux 播放器封装 — MuxPlayerWrapper.tsx
 * =============================================================================
 *
 * 【这个组件是干什么的？】
 * 对 @mux/mux-player-react 的 MuxPlayer 做一层薄封装，统一传入 playbackId、标题和播放配置。
 * 播放器内部会自己向 Mux 请求 HLS 流（.m3u8 + 分片），实现自适应码率、秒开等，无需手写 video 标签。
 *
 * 【为什么不用原生 <video>？】
 * Mux 提供的是 HLS 流（多清晰度、按需加载分片）。用官方 MuxPlayer 可以自动处理协议、CC 字幕、
 * 键盘快捷键、无障碍（A11y）等，避免自己造轮子。
 *
 * 【streamType="on-demand"】
 * 表示点播（录屏回放），不是直播。autoPlay={false} 避免一进页就自动播放，体验更可控。
 */

'use client';

import MuxPlayer from '@mux/mux-player-react';

interface MuxPlayerWrapperProps {
  playbackId: string;
  title?: string;
}

export default function MuxPlayerWrapper({ playbackId, title }: MuxPlayerWrapperProps) {
  return (
    <MuxPlayer
      playbackId={playbackId}
      metadata={{
        video_title: title || 'Screen Recording',
      }}
      streamType="on-demand"
      autoPlay={false}
      accentColor="#3b82f6"
    />
  );
}
