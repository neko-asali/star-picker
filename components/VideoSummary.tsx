/**
 * =============================================================================
 * AI 视频摘要 — VideoSummary.tsx
 * =============================================================================
 *
 * 【这个组件是干什么的？】
 * 播放页上的「生成 AI 摘要」按钮：用户点击后调用服务端 generateVideoSummary(playbackId)，
 * 底层用 Mux AI（+ OpenAI）根据视频自动字幕生成「建议标题、描述摘要、标签」。生成完成后
 * 在组件内展示，可作为视频说明或后续搜索/推荐的依据。
 *
 * 【大白话】
 * 点一下「Generate AI Summary」，服务器会拿这条视频的字幕去让 AI 总结成标题、一段话和若干标签，
 * 再显示在页面上；失败则显示「Try Again」。
 *
 * 【依赖】
 * 需要服务端配置 OPENAI_API_KEY；且视频须为 Mux Plus 档位并已有自动字幕（transcript ready）。
 */

'use client';

import { useState } from 'react';
import { generateVideoSummary } from '@/app/actions';
import { Sparkles, Loader2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface SummaryData {
  title: string;
  summary: string;
  tags: string[];
}

export default function VideoSummary({ playbackId }: { playbackId: string }) {
  const { t } = useLanguage();
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    const result = await generateVideoSummary(playbackId);
    if (result) {
      setSummary(result);
    } else {
      setErrorMessage(t.video.tryAgain);
    }
    setIsGenerating(false);
  };

  if (summary) {
    return (
      <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
        <h3 className="text-lg font-bold text-white mb-2">{summary.title}</h3>
        <p className="text-slate-300 text-sm leading-relaxed mb-4">{summary.summary}</p>
        <div className="flex flex-wrap gap-2">
          {summary.tags.map((tag: string) => (
            <span
              key={tag}
              className="bg-blue-500/20 text-blue-400 px-3 py-1 rounded-full text-xs font-medium"
            >
              #{tag}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={handleGenerate}
      disabled={isGenerating}
      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-600/50 text-white rounded-lg font-medium transition"
    >
        {isGenerating ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          {t.video.analyzing}
        </>
      ) : errorMessage ? (
        <span className="flex flex-col items-center gap-1">
          <span>{errorMessage}</span>
          <span className="text-sm opacity-90">{t.video.clickToRetry}</span>
        </span>
      ) : (
        <>
          <Sparkles className="w-4 h-4" />
          {t.video.generateSummary}
        </>
      )}
    </button>
  );
}
