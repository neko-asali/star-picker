/**
 * =============================================================================
 * 视频/字幕状态轮询 — VideoStatusPoller.tsx
 * =============================================================================
 *
 * 【这个组件是干什么的？】
 * 播放页在「视频尚未转码完成」或「字幕尚未生成」时显示「Processing...」占位，并每隔 3 秒
 * 调一次 getAssetStatus；一旦 status 或 transcriptStatus 变为 ready，就 router.refresh() 让
 * 服务端重新拉数据并渲染播放器/字幕。视频已就绪后若只等字幕，组件仍会轮询直到 transcript 就绪。
 *
 * 【大白话】
 * 用户刚上传完跳过来，Mux 还在转码，页面先显示转圈；每 3 秒问一次「好了没」，好了就刷新整页，
 * 播放器和字幕就出来了。生产环境可改为依赖 Webhook + 短轮询自己的接口，见 NOTE 全局 P1。
 *
 * 【isVideoReady 的用法】
 * 父组件根据首屏 getAssetStatus 结果传入。false 时显示占位并轮询；true 时若 transcript 未就绪
 * 仍轮询但不显示占位（播放器已可见）。两边都 ready 后本组件 return null，不再渲染。
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAssetStatus } from '@/app/actions';
import { Loader2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function VideoStatusPoller({
  id,
  isVideoReady
}: {
  id: string;
  isVideoReady: boolean;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  /** 轮询上限：约 2 分钟（40 × 3s），超时后提示（VP-P1） */
  const POLL_MAX_ATTEMPTS = 40;
  const [timedOut, setTimedOut] = useState(false);
  const attemptsRef = useRef(0);

  useEffect(() => {
    attemptsRef.current = 0;
    const checkStatus = async () => {
      attemptsRef.current++;
      if (attemptsRef.current > POLL_MAX_ATTEMPTS) {
        setTimedOut(true);
        return;
      }
      const { status, transcriptStatus } = await getAssetStatus(id);
      if (!isVideoReady && status === 'ready') {
        router.refresh();
      }
      if (isVideoReady && transcriptStatus === 'ready') {
        router.refresh();
      }
    };
    const interval = setInterval(checkStatus, 3000);
    return () => clearInterval(interval);
  }, [id, isVideoReady, router]);

  if (isVideoReady) return null;

  if (timedOut) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-900 p-4 text-center">
        <p className="text-sm">{t.video.processingLong}</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-900">
      <Loader2 className="w-8 h-8 mb-4 animate-spin text-blue-500" />
      <p>{t.video.processingVideo}</p>
    </div>
  );
}
