'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createUploadUrl, getAssetIdFromUpload } from '@/app/actions';
import { Upload, Loader2, FileVideo } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const POLL_MAX_ATTEMPTS = 120;

export default function LocalUpload() {
  const { t } = useLanguage();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (selected: File | null) => {
    if (!selected) {
      setFile(null);
      setUploadError(null);
      return;
    }
    if (!selected.type.startsWith('video/')) {
      setUploadError(t.home.pleaseSelectVideo);
      return;
    }
    setFile(selected);
    setUploadError(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    handleFile(f ?? null);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    handleFile(f ?? null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const uploadConfig = await createUploadUrl();
      const putRes = await fetch(uploadConfig.url, {
        method: 'PUT',
        body: file,
      });
      if (!putRes.ok) throw new Error('Upload failed');

      let attempts = 0;
      while (attempts < POLL_MAX_ATTEMPTS) {
        const result = await getAssetIdFromUpload(uploadConfig.id);
        if (result.playbackId) {
          router.push(`/video/${result.playbackId}`);
          return;
        }
        attempts++;
        await new Promise((r) => setTimeout(r, 1000));
      }
      setUploadError(t.recorder.processingLong);
      router.push('/dashboard');
    } catch (err) {
      console.error('Upload failed', err);
      setUploadError(t.recorder.uploadError);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 p-8 bg-slate-900 rounded-xl border border-slate-700 w-full max-w-md shadow-2xl">
      <h2 className="text-2xl font-bold text-white">{t.home.sectionLocal}</h2>
      <p className="text-slate-400 text-sm text-center -mt-2">{t.home.sectionLocalDesc}</p>

      {/* 选择文件区域：点击或拖拽 */}
      {!file ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`w-full aspect-video rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-2 cursor-pointer transition ${
            isDragging
              ? 'border-blue-500 bg-slate-800'
              : 'border-slate-600 hover:border-slate-500 hover:bg-slate-800/50'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={handleInputChange}
          />
          <Upload className="w-12 h-12 text-slate-500" />
          <span className="text-slate-400 text-sm">{t.home.chooseFile}</span>
          <span className="text-slate-500 text-xs">{t.home.orDrag}</span>
        </div>
      ) : (
        <div className="w-full aspect-video rounded-lg border border-slate-700 bg-slate-800 flex flex-col items-center justify-center gap-3 p-4">
          <FileVideo className="w-12 h-12 text-emerald-400" />
          <span className="text-slate-300 text-sm truncate max-w-full" title={file.name}>
            {file.name}
          </span>
          <span className="text-slate-500 text-xs">{t.home.selectedFile}</span>
          <button
            type="button"
            onClick={() => setFile(null)}
            className="text-slate-500 hover:text-white text-xs"
          >
            {t.home.chooseAnother}
          </button>
        </div>
      )}

      {uploadError && (
        <p className="w-full text-amber-400 text-sm text-center">{uploadError}</p>
      )}

      {file && (
        <button
          onClick={handleUpload}
          disabled={isUploading}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium flex justify-center items-center gap-2 disabled:opacity-50"
        >
          {isUploading ? (
            <Loader2 className="animate-spin w-5 h-5" />
          ) : (
            <Upload className="w-5 h-5" />
          )}
          {isUploading ? t.home.uploading : t.home.uploadAndParse}
        </button>
      )}
    </div>
  );
}
