"use client";

import { useState } from "react";
import type { VideoPlan } from "@/lib/videoPlan";

const DURATION_OPTIONS = [15, 30, 60] as const;

type PlanPanelProps = {
  plan: VideoPlan | null;
  onPlanGenerated: (plan: VideoPlan) => void;
  onProceedToEdit: () => void;
};

export default function PlanPanel({ plan, onPlanGenerated, onProceedToEdit }: PlanPanelProps) {
  const [theme, setTheme] = useState("");
  const [target, setTarget] = useState("");
  const [durationSeconds, setDurationSeconds] = useState<(typeof DURATION_OPTIONS)[number]>(30);
  const [tone, setTone] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    if (!theme.trim() || !target.trim() || isGenerating) return;

    setIsGenerating(true);
    setError(null);

    try {
      const res = await fetch("/api/studio/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme, target, durationSeconds, tone }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "エラーが発生しました。");
        return;
      }

      onPlanGenerated(data as VideoPlan);
    } catch {
      setError("通信に失敗しました。ネットワークを確認してください。");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-y-auto sm:flex-row">
      <section className="w-full shrink-0 border-b border-black/[.08] p-4 dark:border-white/[.145] sm:h-full sm:w-80 sm:overflow-y-auto sm:border-b-0 sm:border-r">
        <h1 className="mb-1 text-lg font-semibold">動画スタジオ（企画）</h1>
        <p className="mb-4 text-sm text-zinc-500 dark:text-zinc-400">
          テーマを入力すると、ショート動画のフック・構成案・テロップ台本をAIが生成します。
        </p>

        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">テーマ</span>
            <textarea
              value={theme}
              onChange={(event) => setTheme(event.target.value)}
              rows={2}
              placeholder="例: 新商品のハンドクリームの使い方紹介"
              className="resize-none rounded-lg border border-black/[.08] bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/[.145]"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">想定視聴者</span>
            <input
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              placeholder="例: 20代〜30代女性、スキンケアに関心がある層"
              className="rounded-lg border border-black/[.08] bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/[.145]"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">尺</span>
            <div className="flex gap-2">
              {DURATION_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setDurationSeconds(option)}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm transition-colors ${
                    durationSeconds === option
                      ? "bg-foreground text-background"
                      : "border border-black/[.08] hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-white/[.08]"
                  }`}
                >
                  {option}秒
                </button>
              ))}
            </div>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">トーン（任意）</span>
            <input
              value={tone}
              onChange={(event) => setTone(event.target.value)}
              placeholder="例: 明るくテンポよく"
              className="rounded-lg border border-black/[.08] bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/[.145]"
            />
          </label>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating || !theme.trim() || !target.trim()}
            className="h-10 shrink-0 rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-opacity disabled:opacity-40"
          >
            {isGenerating ? "生成中..." : "企画案を生成"}
          </button>

          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>
      </section>

      <main className="flex min-h-0 flex-1 flex-col p-4">
        {!plan && !isGenerating && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            左のフォームにテーマと想定視聴者を入力して「企画案を生成」を押してください。
          </p>
        )}
        {isGenerating && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">企画案を生成しています...</p>
        )}

        {plan && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">生成結果</h2>
              <button
                type="button"
                onClick={onProceedToEdit}
                className="h-9 shrink-0 rounded-lg bg-foreground px-3 text-sm font-medium text-background"
              >
                この台本で編集に進む →
              </button>
            </div>

            <div>
              <h2 className="mb-1 text-sm font-semibold text-zinc-500 dark:text-zinc-400">フック（最初の3秒）</h2>
              <p className="rounded-lg bg-black/[.04] px-4 py-3 text-sm dark:bg-white/[.08]">{plan.hook}</p>
            </div>

            <div>
              <h2 className="mb-1 text-sm font-semibold text-zinc-500 dark:text-zinc-400">構成案</h2>
              <ol className="flex flex-wrap gap-2">
                {plan.structure.map((item, index) => (
                  <li
                    key={index}
                    className="rounded-full border border-black/[.08] px-3 py-1 text-xs dark:border-white/[.145]"
                  >
                    {index + 1}. {item}
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <h2 className="mb-2 text-sm font-semibold text-zinc-500 dark:text-zinc-400">テロップ台本</h2>
              <ul className="flex flex-col gap-3">
                {plan.scenes.map((scene, index) => (
                  <li
                    key={index}
                    className="rounded-lg border border-black/[.08] p-3 text-sm dark:border-white/[.145]"
                  >
                    <div className="mb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      {scene.timeRange}
                    </div>
                    <div className="mb-1">
                      <span className="font-medium">テロップ: </span>
                      {scene.caption}
                    </div>
                    <div className="mb-1">
                      <span className="font-medium">ナレーション: </span>
                      {scene.narration}
                    </div>
                    <div className="text-zinc-500 dark:text-zinc-400">
                      <span className="font-medium">映像メモ: </span>
                      {scene.visualNote}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
