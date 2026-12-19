"use client";

import { useEffect, useRef, useState } from "react";
import type { VideoPlan } from "@/lib/videoPlan";
import { exportVideo } from "@/lib/videoExport";

type ClipItem = {
  id: string;
  kind: "video" | "image";
  file: File;
  previewUrl: string;
  trimStart: number;
  durationSeconds: number;
  caption: string;
};

const DEFAULT_IMAGE_DURATION = 3;
const DEFAULT_VIDEO_DURATION = 5;

function probeVideoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      resolve(Number.isFinite(video.duration) ? video.duration : DEFAULT_VIDEO_DURATION);
      URL.revokeObjectURL(video.src);
    };
    video.onerror = () => resolve(DEFAULT_VIDEO_DURATION);
    video.src = URL.createObjectURL(file);
  });
}

function createId(): string {
  return Math.random().toString(36).slice(2);
}

export default function EditorPanel({ plan }: { plan: VideoPlan | null }) {
  const [clips, setClips] = useState<ClipItem[]>([]);
  const [bgmFile, setBgmFile] = useState<File | null>(null);
  const [bgmVolume, setBgmVolume] = useState(0.6);
  const [isExporting, setIsExporting] = useState(false);
  const [stage, setStage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      clips.forEach((clip) => URL.revokeObjectURL(clip.previewUrl));
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFilesSelected(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    const startIndex = clips.length;
    const files = Array.from(fileList);
    const newClips: ClipItem[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const isVideo = file.type.startsWith("video/");
      const isImage = file.type.startsWith("image/");
      if (!isVideo && !isImage) continue;

      const sceneIndex = startIndex + newClips.length;
      const prefillCaption = plan?.scenes[sceneIndex]?.caption ?? "";

      newClips.push({
        id: createId(),
        kind: isVideo ? "video" : "image",
        file,
        previewUrl: URL.createObjectURL(file),
        trimStart: 0,
        durationSeconds: isVideo
          ? Math.min(DEFAULT_VIDEO_DURATION, await probeVideoDuration(file))
          : DEFAULT_IMAGE_DURATION,
        caption: prefillCaption,
      });
    }

    setClips((prev) => [...prev, ...newClips]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function updateClip(id: string, patch: Partial<ClipItem>) {
    setClips((prev) => prev.map((clip) => (clip.id === id ? { ...clip, ...patch } : clip)));
  }

  function removeClip(id: string) {
    setClips((prev) => {
      const target = prev.find((clip) => clip.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((clip) => clip.id !== id);
    });
  }

  function moveClip(id: string, direction: -1 | 1) {
    setClips((prev) => {
      const index = prev.findIndex((clip) => clip.id === id);
      const targetIndex = index + direction;
      if (index < 0 || targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  }

  const totalDuration = clips.reduce((sum, clip) => sum + clip.durationSeconds, 0);

  async function handleExport() {
    if (clips.length === 0 || isExporting) return;

    setIsExporting(true);
    setError(null);
    setStage("動画エンジンを読み込み中...（初回は時間がかかります）");
    if (resultUrl) {
      URL.revokeObjectURL(resultUrl);
      setResultUrl(null);
    }

    try {
      const blob = await exportVideo({
        clips: clips.map((clip) => ({
          kind: clip.kind,
          file: clip.file,
          trimStart: clip.trimStart,
          durationSeconds: clip.durationSeconds,
          caption: clip.caption,
        })),
        bgm: bgmFile ? { file: bgmFile, volume: bgmVolume } : null,
        onStage: setStage,
      });
      setResultUrl(URL.createObjectURL(blob));
    } catch (err) {
      console.error("Video export error", err);
      setError("動画の書き出しに失敗しました。クリップの形式やサイズを確認して再試行してください。");
    } finally {
      setIsExporting(false);
      setStage(null);
    }
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-y-auto">
      <div className="flex flex-col gap-4 p-4">
        <div>
          <h1 className="mb-1 text-lg font-semibold">動画スタジオ（編集）</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            クリップ（動画・画像）を追加し、順番・長さ・テロップを設定して縦型（9:16）のショート動画として書き出します。
            {plan && " 企画フェーズの台本からテロップを自動で入れています。"}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            ※ 現バージョンでは元動画の音声は使用されません。音声はBGMのみが使用されます。
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,image/*"
            multiple
            onChange={(event) => handleFilesSelected(event.target.files)}
            className="hidden"
            id="clip-file-input"
          />
          <label
            htmlFor="clip-file-input"
            className="inline-block cursor-pointer rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background"
          >
            クリップを追加
          </label>
          <span className="ml-3 text-sm text-zinc-500 dark:text-zinc-400">
            合計 {totalDuration.toFixed(1)} 秒 / {clips.length} クリップ
          </span>
        </div>

        {clips.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            まだクリップがありません。「クリップを追加」から動画・画像ファイルを選んでください。
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {clips.map((clip, index) => (
              <li
                key={clip.id}
                className="flex flex-col gap-3 rounded-lg border border-black/[.08] p-3 dark:border-white/[.145] sm:flex-row"
              >
                <div className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black/[.04] dark:bg-white/[.08] sm:w-28">
                  {clip.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={clip.previewUrl} alt="" className="h-20 w-28 object-cover sm:h-28" />
                  ) : (
                    <video src={clip.previewUrl} className="h-20 w-28 object-cover sm:h-28" muted />
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">
                      #{index + 1} {clip.kind === "video" ? "動画" : "画像"} / {clip.file.name}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => moveClip(clip.id, -1)}
                        disabled={index === 0}
                        className="rounded px-2 py-1 text-xs hover:bg-black/[.04] disabled:opacity-30 dark:hover:bg-white/[.08]"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        onClick={() => moveClip(clip.id, 1)}
                        disabled={index === clips.length - 1}
                        className="rounded px-2 py-1 text-xs hover:bg-black/[.04] disabled:opacity-30 dark:hover:bg-white/[.08]"
                      >
                        ▼
                      </button>
                      <button
                        type="button"
                        onClick={() => removeClip(clip.id)}
                        className="rounded px-2 py-1 text-xs text-red-600 hover:bg-black/[.04] dark:text-red-400 dark:hover:bg-white/[.08]"
                      >
                        削除
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {clip.kind === "video" && (
                      <label className="flex items-center gap-1">
                        開始位置(秒)
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={clip.trimStart}
                          onChange={(event) =>
                            updateClip(clip.id, { trimStart: Math.max(0, Number(event.target.value) || 0) })
                          }
                          className="w-20 rounded border border-black/[.08] bg-transparent px-2 py-1 dark:border-white/[.145]"
                        />
                      </label>
                    )}
                    <label className="flex items-center gap-1">
                      長さ(秒)
                      <input
                        type="number"
                        min={0.5}
                        step={0.5}
                        value={clip.durationSeconds}
                        onChange={(event) =>
                          updateClip(clip.id, {
                            durationSeconds: Math.max(0.5, Number(event.target.value) || 0.5),
                          })
                        }
                        className="w-20 rounded border border-black/[.08] bg-transparent px-2 py-1 dark:border-white/[.145]"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1">
                    テロップ
                    <textarea
                      value={clip.caption}
                      onChange={(event) => updateClip(clip.id, { caption: event.target.value })}
                      rows={2}
                      placeholder="このクリップに表示するテロップ（空欄なら非表示）"
                      className="resize-none rounded border border-black/[.08] bg-transparent px-2 py-1 text-sm outline-none focus:border-foreground dark:border-white/[.145]"
                    />
                  </label>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="rounded-lg border border-black/[.08] p-3 dark:border-white/[.145]">
          <h2 className="mb-2 text-sm font-semibold">BGM（任意）</h2>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <input
              type="file"
              accept="audio/*"
              onChange={(event) => setBgmFile(event.target.files?.[0] ?? null)}
            />
            {bgmFile && (
              <>
                <span className="text-zinc-500 dark:text-zinc-400">{bgmFile.name}</span>
                <label className="flex items-center gap-2">
                  音量
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={bgmVolume}
                    onChange={(event) => setBgmVolume(Number(event.target.value))}
                  />
                  {Math.round(bgmVolume * 100)}%
                </label>
                <button
                  type="button"
                  onClick={() => setBgmFile(null)}
                  className="text-xs text-red-600 dark:text-red-400"
                >
                  削除
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={clips.length === 0 || isExporting}
            className="h-10 w-fit shrink-0 rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-opacity disabled:opacity-40"
          >
            {isExporting ? "書き出し中..." : "動画を書き出す"}
          </button>
          {stage && <p className="text-sm text-zinc-500 dark:text-zinc-400">{stage}</p>}
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>

        {resultUrl && (
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold">書き出し結果</h2>
            <video src={resultUrl} controls className="w-full max-w-xs rounded-lg" />
            <a
              href={resultUrl}
              download="short-video.mp4"
              className="w-fit rounded-lg border border-black/[.08] px-4 py-2 text-sm font-medium hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-white/[.08]"
            >
              ダウンロード
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
