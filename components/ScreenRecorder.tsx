/**
 * =============================================================================
 * 录屏核心组件 — ScreenRecorder.tsx
 * =============================================================================
 *
 * 【这个组件是干什么的？】
 * 整个应用的「录制心脏」：负责在浏览器里捕获屏幕画面 + 麦克风声音，合并成一条音视频流，
 * 用 MediaRecorder 录成 WebM 文件；录制结束后用户点「上传」，组件向服务器要直传地址，
 * 把视频直接传到 Mux，然后轮询直到转码完成并跳转到播放页。
 *
 * 【为什么必须写 'use client'？】
 * 这里用到了浏览器专属 API：getDisplayMedia（选屏幕/窗口）、getUserMedia（麦克风）、
 * MediaRecorder（录制）、useState/useRef（交互状态）。这些只能在客户端运行。
 *
 * 【大白话流程】
 * 1. 用户点「开始录制」→ 浏览器弹出「选择要分享的屏幕/窗口」→ 选完后同时要麦克风权限。
 * 2. 把「画面」和「声音」拼成一条流，一边在预览区实时播放，一边用 MediaRecorder 往内存里录。
 * 3. 用户点「停止录制」→ 把录下来的碎片拼成一个完整视频文件（Blob），并关掉所有摄像头/麦克风指示灯。
 * 4. 用户点「上传并分享」→ 向咱们服务器要一个临时上传链接 → 浏览器直接把视频 PUT 到 Mux → 每隔 1 秒问一次「好了没」→ 一拿到播放 ID 就跳转到 /video/[id]。
 */

'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createUploadUrl, getAssetIdFromUpload } from '@/app/actions';
import { Loader2, StopCircle, Monitor, Video } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function ScreenRecorder() {
    const { t } = useLanguage();
    // -------------------------------------------------------------------------
    // 状态：是否正在录制、是否正在上传、录制完成后的视频 Blob
    // -------------------------------------------------------------------------
    const [isRecording, setIsRecording] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [mediaBlob, setMediaBlob] = useState<Blob | null>(null);
    /** 上传失败时的提示（R-U1）；不暴露 uploadConfig 等敏感信息（R-S1） */
    const [uploadError, setUploadError] = useState<string | null>(null);
    /** 录制前权限被拒绝时的提示（R-U2） */
    const [permissionError, setPermissionError] = useState<string | null>(null);

    // -------------------------------------------------------------------------
    // 用 Ref 存「会变但不需要触发界面重绘」的东西，避免录制过程中频繁 re-render
    // -------------------------------------------------------------------------
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);  // 录制器实例
    const chunksRef = useRef<Blob[]>([]);                         // 录制过程中产生的数据块，最后合并成一个大 Blob
    const screenStreamRef = useRef<MediaStream | null>(null);     // 屏幕流，停止时要关掉上面的轨道（灭掉浏览器红灯）
    const micStreamRef = useRef<MediaStream | null>(null);        // 麦克风流，同上
    const liveVideoRef = useRef<HTMLVideoElement>(null);           // 预览用的 <video> 节点

    const router = useRouter();

    /**
     * -------------------------------------------------------------------------
     * startRecording — 开始录制（屏幕 + 麦克风 → 合并 → 预览 + MediaRecorder）
     * -------------------------------------------------------------------------
     *
     * 【大白话】
     * 先向浏览器要「屏幕/窗口」画面（用户会看到系统弹窗选择分享哪一块），再要麦克风。
     * 浏览器默认把这两个当成两条独立的流，直接录会只录到画面没声音，所以必须手动
     * 新建一条 MediaStream，把「一个视频轨道 + 一个音频轨道」塞进去，再交给 MediaRecorder。
     * 预览的 <video> 必须 muted，否则扬声器播出的声音会被麦克风再录进去，形成刺耳回音。
     */
    const startRecording = async () => {
        try {
            // Step 1: 捕获屏幕（或某个窗口/标签页）。audio: false 表示不抓系统内部声音，避免和麦克风冲突
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: false,
            });

            // Step 2: 捕获麦克风。回声消除和噪声抑制必须开，否则音质差、容易啸叫
            const micStream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    sampleRate: 44100,
                },
                video: false,
            });

            // Step 3: 存引用，方便在 onstop 里统一关掉所有轨道（否则浏览器会一直亮着「正在录音」红灯）
            screenStreamRef.current = screenStream;
            micStreamRef.current = micStream;

            // Step 4: 合并成一条流 —— 一条流里既有「一个视频轨道」又有「一个音频轨道」，录出来才有画面+声音
            const combinedStream = new MediaStream([
                ...screenStream.getVideoTracks(),
                ...micStream.getAudioTracks(),
            ]);

            // Step 5: 把合并后的流绑到预览 <video> 上，用户能看到自己在录什么。必须 muted，防止回音
            if (liveVideoRef.current) {
                liveVideoRef.current.srcObject = combinedStream;
            }

            // Step 6: 创建录制器，指定 WebM + VP9（画质好、主流浏览器都支持）
            const mediaRecorder = new MediaRecorder(combinedStream, {
                mimeType: 'video/webm; codecs=vp9',
            });

            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            // Step 7: 录制过程中会不断吐出「数据块」，全部塞进数组，最后再拼成一个大文件
            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) chunksRef.current.push(event.data);
            };

            // Step 8: 用户点「停止」或系统「停止共享」后触发。拼 Blob、清预览、关掉所有轨道（灭红灯）
            mediaRecorder.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: 'video/webm' });
                setMediaBlob(blob);

                if (liveVideoRef.current) {
                    liveVideoRef.current.srcObject = null;
                }

                // 关键：必须 stop 每个 track，否则浏览器标签页上的录制指示灯会一直红着，用户会以为还在被监听
                screenStreamRef.current?.getTracks().forEach((t: MediaStreamTrack) => t.stop());
                micStreamRef.current?.getTracks().forEach((t: MediaStreamTrack) => t.stop());
            };

            // Step 9: 真正开始录
            mediaRecorder.start();
            setIsRecording(true);

            // Step 10: 用户若在系统弹窗里点「停止共享」，浏览器会结束屏幕轨道，这里监听并同步停止录制
            screenStream.getVideoTracks()[0].onended = stopRecording;
            setPermissionError(null);
        } catch (err) {
            console.error('Error starting recording:', err);
            setPermissionError(t.recorder.permissionError);
        }
    };

    /**
     * -------------------------------------------------------------------------
     * stopRecording — 停止录制（只停 MediaRecorder，具体清理在 onstop 里做）
     * -------------------------------------------------------------------------
     */
    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    /**
     * -------------------------------------------------------------------------
     * handleUpload — 直传：向服务器要 URL → 浏览器直接 PUT 到 Mux → 轮询 → 跳转播放页
     * -------------------------------------------------------------------------
     *
     * 【大白话】
     * 服务器只给一个「临时上传地址」，视频文件从用户电脑直接发到 Mux，不经过我们服务器。
     * 传完后 Mux 还要转码 10～30 秒，所以用 while(true) 每秒问一次「有 playbackId 了吗」，
     * 一有就跳转到 /video/[playbackId]。生产环境建议改成 Webhook 回调 + 短轮询自己接口，见 NOTE.md。
     */
    /** 轮询上限：最多 60 次（约 1 分钟）或 120 次（2 分钟），避免无限轮询（R-P2） */
    const POLL_MAX_ATTEMPTS = 120;

    const handleUpload = async () => {
        if (!mediaBlob) return;

        setIsUploading(true);
        setUploadError(null);

        try {
            const uploadConfig = await createUploadUrl();
            const putRes = await fetch(uploadConfig.url, {
                method: 'PUT',
                body: mediaBlob,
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
                await new Promise(r => setTimeout(r, 1000));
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
            <h2 className="text-xl font-bold text-white">{t.home.sectionRecord}</h2>
            <p className="text-slate-400 text-sm text-center -mt-2">{t.home.sectionRecordDesc}</p>
            <h3 className="text-lg font-semibold text-slate-300">
                {isRecording ? t.recorder.recording : t.recorder.title}
            </h3>

            {/* 预览区：录制中显示实时画面，录制后有 Blob 时显示「录制完成」，否则显示占位 */}
            <div className="w-full aspect-video bg-black rounded-lg border border-slate-800 flex items-center justify-center relative overflow-hidden">
                {/* 录制中的实时画面（必须 muted 防回音） */}
                <video
                    ref={liveVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${isRecording ? 'block' : 'hidden'}`}
                />

                {/* 已停止录制且已有视频文件：显示「录制完成」提示 */}
                {!isRecording && mediaBlob && (
                    <div className="text-emerald-400 flex flex-col items-center">
                        <Video className="w-12 h-12 mb-2" />
                        <span>{t.recorder.recordingReady}</span>
                    </div>
                )}

                {/* 未录制且还没有 Blob：占位文案 */}
                {!isRecording && !mediaBlob && (
                    <div className="text-slate-600 flex flex-col items-center">
                        <Monitor className="w-12 h-12 mb-2 opacity-50" />
                        <span>{t.recorder.previewArea}</span>
                        {permissionError && (
                            <span className="mt-2 text-amber-400 text-sm text-center px-2">{permissionError}</span>
                        )}
                    </div>
                )}

                {/* 录制中右上角红点指示 */}
                {isRecording && (
                    <div className="absolute top-4 right-4 animate-pulse">
                        <div className="w-3 h-3 bg-red-500 rounded-full shadow-[0_0_10px_rgba(239,68,68,0.6)]" />
                    </div>
                )}
            </div>

            {/* 按钮：未录时「开始录制」；录制中「停止」；有 Blob 时「上传并分享」 */}
            <div className="flex w-full gap-4">
                {!isRecording && !mediaBlob && (
                    <button
                        onClick={startRecording}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
                    >
                        {t.recorder.startRecording}
                    </button>
                )}

                {isRecording && (
                    <button
                        onClick={stopRecording}
                        className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium flex justify-center items-center gap-2"
                    >
                        <StopCircle className="w-5 h-5" /> {t.recorder.stopRecording}
                    </button>
                )}

                {mediaBlob && (
                    <>
                        {uploadError && (
                            <p className="w-full text-amber-400 text-sm text-center">{uploadError}</p>
                        )}
                        <button
                            onClick={handleUpload}
                            disabled={isUploading}
                            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium flex justify-center items-center gap-2 disabled:opacity-50"
                        >
                            {isUploading ? <Loader2 className="animate-spin w-5 h-5" /> : uploadError ? t.recorder.retryUpload : t.recorder.uploadAndShare}
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}
