/**
 * =============================================================================
 * 分享按钮 — ShareButton.tsx
 * =============================================================================
 *
 * 【这个组件是干什么的？】
 * 一键把当前页面 URL（即当前视频播放链接）复制到剪贴板，并给用户「已复制」的视觉反馈（约 2 秒后恢复）。
 * 典型用在播放页，方便用户把链接发给同事或贴到文档里。
 *
 * 【实现方式】
 * 使用浏览器 Clipboard API：navigator.clipboard.writeText(window.location.href)。在 HTTPS 或
 * localhost 下无需额外权限；若在非安全上下文可能需降级到 document.execCommand('copy')。
 *
 * 【无 props】
 * 不接收 playbackId 等，直接复制当前 URL，因此必须放在「当前路由已是播放页」的上下文中使用。
 */

'use client';

import { useState } from 'react';
import { Share2, Check } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function ShareButton() {
  const [copied, setCopied] = useState(false);
  const { t } = useLanguage();

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleShare}
      className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
    >
      {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
      {copied ? t.video.copiedLink : t.video.shareVideo}
    </button>
  );
}
