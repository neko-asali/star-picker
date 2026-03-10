'use client';

import Link from 'next/link';
import VideoThumbnail from '@/components/VideoThumbnail';
import { useLanguage } from '@/contexts/LanguageContext';

type VideoItem = {
  id: string;
  created_at: number | string;
  status?: string;
  playback_ids?: { id: string }[];
};

export default function DashboardContent({ videos }: { videos: VideoItem[] }) {
  const { t } = useLanguage();

  if (videos.length === 0) {
    return (
      <div className="text-center py-20 text-slate-500">
        <p className="text-lg mb-4">{t.dashboard.noRecordings}</p>
        <Link href="/" className="text-blue-400 hover:text-blue-300">
          {t.dashboard.createFirst}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {videos.map((video) => (
        <div
          key={video.id}
          className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden hover:border-slate-700 transition group"
        >
          <Link
            href={`/video/${video.playback_ids?.[0]?.id}`}
            className="block relative aspect-video bg-black"
          >
            {video.status === 'ready' && video.playback_ids?.[0] ? (
              <VideoThumbnail playbackId={video.playback_ids[0].id} />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
                {t.dashboard.processing}
              </div>
            )}
          </Link>
          <div className="p-4">
            <p className="text-sm text-slate-300">
              {new Date(Number(video.created_at) * 1000).toLocaleDateString()}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
