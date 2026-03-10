/**
 * =============================================================================
 * 视频播放落地页 — app/video/[id]/page.tsx（路由 /video/[playbackId]）
 * =============================================================================
 *
 * 【这个页面是干什么的？】
 * 单个视频的播放与详情页：URL 里的 id 即 Mux 的 playbackId。服务端先调 getAssetStatus
 * 拿到「视频是否可播」「字幕是否就绪」以及解析好的 transcript 数组；左侧放播放器 + 分享/下载，
 * 右侧放 AI 逐字稿；若视频或字幕还在处理中，由 VideoStatusPoller 轮询并在就绪后刷新页面。
 *
 * 【大白话】
 * 用户上传完跳转过来或从仪表盘点进来，看到播放器（若已转码好）和右侧字幕。可分享链接、
 * 下载 MP4（依赖 Mux Plus 档位）、一键生成 AI 摘要。未就绪时显示「Processing...」并自动轮询。
 *
 * 【权限】
 * 当前只要知道 playbackId 就能访问。若做私密视频，需在本页或 API 层做「当前用户是否有权看」
 * 校验，再决定是否渲染播放器或返回 403，见 NOTE 全局 S4。
 */

import { getAssetStatus } from '@/app/actions';
import VideoNotFound from '@/components/VideoNotFound';
import VideoPageContent from '@/components/VideoPageContent';

export default async function VideoPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: playbackId } = await params;
  const { status, transcriptStatus, transcript } = await getAssetStatus(playbackId);

  const isVideoReady = status === 'ready';
  const isTranscriptReady = transcriptStatus === 'ready';
  const isErrored = status === 'errored';

  const downloadUrl = `https://stream.mux.com/${playbackId}/high.mp4?download=screen-recording.mp4`;

  if (isErrored) {
    return <VideoNotFound />;
  }

  return (
    <VideoPageContent
      playbackId={playbackId}
      isVideoReady={isVideoReady}
      isTranscriptReady={isTranscriptReady}
      transcript={transcript}
      downloadUrl={downloadUrl}
    />
  );
}
