/**
 * =============================================================================
 * 服务端操作模块 (Server Actions) — app/actions.ts
 * =============================================================================
 *
 * 【这个文件是干什么的？】
 * 本文件里的所有函数都运行在「你的 Next.js 服务器」上，而不是在用户浏览器里。
 * 它们负责和 Mux 视频云服务「对话」：申请上传链接、查视频状态、拉字幕、生成 AI 摘要等。
 * 前端不能直接拿着 Mux 的密钥去请求，否则密钥会暴露；所以必须通过这里「中转请求」。
 *
 * 【为什么写 'use server'？】
 * 这是 Next.js 15 的约定：标记为 'use server' 后，这些函数可以被前端组件像调普通函数一样调用，
 * 但实际执行在服务端，敏感信息（如 MUX_TOKEN_SECRET）永远不会发到浏览器。
 *
 * 【核心概念：直传架构】
 * 我们采用「直传」：服务器只负责向 Mux 要一个「临时上传地址」，真正传视频大文件的是
 * 用户浏览器直接传到 Mux，服务器不碰视频文件，避免内存和带宽爆炸。
 */

'use server';

import Mux from '@mux/mux-node';

// -----------------------------------------------------------------------------
// 初始化 Mux 客户端（仅服务端可见，密钥来自环境变量 .env.local）
// -----------------------------------------------------------------------------
const mux = new Mux({
    tokenId: process.env.MUX_TOKEN_ID,
    tokenSecret: process.env.MUX_TOKEN_SECRET,
});

/**
 * -------------------------------------------------------------------------
 * createUploadUrl — 申请「一次性」直传地址
 * -------------------------------------------------------------------------
 *
 * 【大白话】
 * 用户点「上传」时，前端会调用这个函数。我们向 Mux 说：「给我一个临时上传链接，
 * 我让用户浏览器直接把视频文件 PUT 到你那里。」Mux 返回一个 URL 和对应的 uploadId，
 * 前端用这个 URL 上传，我们的服务器自始至终不接触视频文件。
 *
 * 【返回值】
 * 包含 url（前端 PUT 用的地址）和 id（uploadId，后续轮询状态时要用）。
 *
 * 【参数配置说明（业务关键）】
 * - playback_policy: ['public'] → 生成出来的视频允许「有链接就能看」，适合分享。
 * - video_quality: 'plus' → 必须用 Plus 档位：支持 MP4 下载 + 后续 Mux AI 能力。
 * - mp4_support: 'standard' → 让 Mux 额外生成标准 MP4，便于用户一键下载。
 * - input[].generated_subtitles → 开启「自动英文字幕」，底层用 Whisper 转写。
 * - cors_origin: 根据环境变量 NEXT_PUBLIC_APP_URL（生产填正式域名），开发/预览不设或为 *，避免 localhost/Vercel 预览上传失败。
 */
export async function createUploadUrl() {
    const corsOrigin = process.env.NEXT_PUBLIC_APP_URL ?? '*';
    const upload = await mux.video.uploads.create({
        new_asset_settings: {
            playback_policy: ['public'],
            video_quality: 'plus',
            mp4_support: 'standard',
            input: [
                {
                    generated_subtitles: [
                        { language_code: 'en', name: 'English (Auto)' }
                    ]
                }
            ]
        },
        cors_origin: corsOrigin,
    });

    return upload;
}

/**
 * -------------------------------------------------------------------------
 * getAssetIdFromUpload — 根据「上传任务 ID」查是否已转码完成，并拿到播放 ID
 * -------------------------------------------------------------------------
 *
 * 【大白话】
 * 用户把视频直传到 Mux 后，Mux 还要转码、切片、生成多清晰度（需要 10～30 秒）。
 * 前端会轮询调用这个函数，传入刚才上传时拿到的 uploadId，我们向 Mux 查：
 * 「这个上传任务对应的视频处理好了吗？如果好了，把 playbackId 给我。」
 * 一旦有 playbackId，前端就可以跳转到播放页 /video/[playbackId]。
 *
 * 【参数】uploadId — 来自 createUploadUrl() 返回的 id。
 *
 * 【返回值】
 * - 若还在处理：{ status: 'waiting' }，无 playbackId。
 * - 若已就绪：{ playbackId: string, status: 'ready' }。
 */
export async function getAssetIdFromUpload(uploadId: string) {
    const upload = await mux.video.uploads.retrieve(uploadId);

    if (upload.asset_id) {
        const asset = await mux.video.assets.retrieve(upload.asset_id);
        return {
            playbackId: asset.playback_ids?.[0]?.id,
            status: asset.status
        };
    }

    return { status: 'waiting' };
}

/**
 * -------------------------------------------------------------------------
 * listVideos — 列出当前 Mux 账户下的所有视频资产（用于仪表盘）
 * -------------------------------------------------------------------------
 *
 * 【大白话】
 * 打开「我的录制」页面时，需要展示所有已上传的视频列表。这里直接调 Mux 的列表接口，
 * 取最近 25 条。注意：生产环境不应依赖「遍历 Mux 全部资产」，而应在自己的数据库
 * （如 PostgreSQL）里存「用户 ↔ 视频 Asset ID」的对应关系，只查当前用户的视频。
 */
export async function listVideos() {
    try {
        const assets = await mux.video.assets.list({
            limit: 25,
        });
        return assets.data;
    } catch (e) {
        console.error("Error listing videos", e);
        return [];
    }
}

/**
 * -------------------------------------------------------------------------
 * formatVttTime — 把 VTT 时间戳格式化成「时:分:秒」
 * -------------------------------------------------------------------------
 *
 * VTT 里时间可能是 "00:00:01.500"，我们只保留 "00:00:01" 用于界面展示。
 */
function formatVttTime(timestamp: string) {
    return timestamp.split('.')[0];
}

/**
 * -------------------------------------------------------------------------
 * getAssetStatus — 根据 playbackId 查视频状态 + 字幕，并解析 VTT 成 JSON
 * -------------------------------------------------------------------------
 *
 * 【大白话】
 * 播放页需要知道两件事：1）视频是否已经可以播（status === 'ready'）；
 * 2）自动字幕是否生成好。如果字幕好了，我们还要去 Mux 把 .vtt 文件拉下来，
 * 用双换行符拆成一块一块，再解析出「时间 + 文本」，变成 [{ time, text }, ...] 给前端，
 * 这样右侧可以展示「AI 逐字稿」并高亮当前句。
 *
 * 【VTT 格式简述】
 * 典型一段：
 *   1
 *   00:00:00.000 --> 00:00:02.500
 *   Hello world
 *
 * 我们用 \n\n 拆成 blocks，每个 block 里第二行是时间轴，第三行起是文本。
 *
 * 【返回值】
 * { status, transcriptStatus, transcript[] }。若出错返回 status/transcriptStatus 为 'errored'。
 */
export async function getAssetStatus(playbackId: string) {
    try {
        const assets = await mux.video.assets.list({ limit: 100 });
        const asset = assets.data.find(a =>
            a.playback_ids?.some(p => p.id === playbackId)
        );

        if (!asset) return { status: 'errored', transcript: [] };

        let transcript: { time: string; text: string }[] = [];
        let transcriptStatus = 'preparing';

        if (asset.status === 'ready' && asset.tracks) {
            const textTrack = asset.tracks.find(
                t => t.type === 'text' && t.text_type === 'subtitles'
            );

            if (textTrack && textTrack.status === 'ready') {
                transcriptStatus = 'ready';

                // Mux 提供的 VTT 地址：按 playbackId + 轨道 id 拼出
                const vttUrl = `https://stream.mux.com/${playbackId}/text/${textTrack.id}.vtt`;
                const response = await fetch(vttUrl);
                const vttText = await response.text();

                const blocks = vttText.split('\n\n');

                transcript = blocks.reduce((acc: { time: string; text: string }[], block) => {
                    const lines = block.split('\n');
                    if (lines.length >= 2 && lines[1].includes('-->')) {
                        const time = formatVttTime(lines[1].split(' --> ')[0]);
                        const text = lines.slice(2).join(' ');
                        if (text.trim()) acc.push({ time, text });
                    }
                    return acc;
                }, []);
            }
        }

        return {
            status: asset.status,
            transcriptStatus,
            transcript
        };
    } catch (e) {
        return { status: 'errored', transcriptStatus: 'errored', transcript: [] };
    }
}

/**
 * -------------------------------------------------------------------------
 * generateVideoSummary — 用 Mux AI 根据字幕生成标题、摘要、标签
 * -------------------------------------------------------------------------
 *
 * 【大白话】
 * 视频转码完成后，如果已经生成了自动字幕，可以点「生成 AI 摘要」。这里会调 Mux AI：
 * 把视频资产 ID 和语调（professional）传过去，它会用底层大模型（需配置 OPENAI_API_KEY）
 * 分析字幕内容，返回建议标题、描述摘要和标签，用于展示在播放页或后续做视频库搜索。
 *
 * 【注意】需要项目里配置 OPENAI_API_KEY，且 Mux 侧 AI 能力依赖 Plus 档位视频。
 */
export async function generateVideoSummary(playbackId: string) {
    try {
        const assets = await mux.video.assets.list({ limit: 100 });
        const asset = assets.data.find(a =>
            a.playback_ids?.some(p => p.id === playbackId)
        );

        if (!asset) {
            throw new Error('Asset not found');
        }

        const { getSummaryAndTags } = await import('@mux/ai/workflows');

        const result = await getSummaryAndTags(asset.id, {
            tone: 'professional',
        });

        return {
            title: result.title,
            summary: result.description,
            tags: result.tags,
        };
    } catch (error) {
        console.error('Error generating summary:', error);
        return null;
    }
}
