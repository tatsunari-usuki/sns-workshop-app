export type VideoPlanRequest = {
  theme: string;
  target: string;
  durationSeconds: 15 | 30 | 60;
  tone: string;
};

export type VideoPlanScene = {
  timeRange: string;
  caption: string;
  narration: string;
  visualNote: string;
};

export type VideoPlan = {
  hook: string;
  structure: string[];
  scenes: VideoPlanScene[];
};

export function isVideoPlanRequest(value: unknown): value is VideoPlanRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.theme === "string" &&
    record.theme.trim().length > 0 &&
    typeof record.target === "string" &&
    record.target.trim().length > 0 &&
    (record.durationSeconds === 15 || record.durationSeconds === 30 || record.durationSeconds === 60) &&
    typeof record.tone === "string"
  );
}

function isVideoPlanScene(value: unknown): value is VideoPlanScene {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.timeRange === "string" &&
    typeof record.caption === "string" &&
    typeof record.narration === "string" &&
    typeof record.visualNote === "string"
  );
}

export function isVideoPlan(value: unknown): value is VideoPlan {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.hook === "string" &&
    Array.isArray(record.structure) &&
    record.structure.every((item) => typeof item === "string") &&
    Array.isArray(record.scenes) &&
    record.scenes.length > 0 &&
    record.scenes.every(isVideoPlanScene)
  );
}

export const VIDEO_PLAN_SYSTEM_PROMPT = `あなたはSNSショート動画（TikTok/Instagram Reels/YouTube Shorts）の構成作家です。
与えられたテーマ・想定視聴者・尺・トーンをもとに、視聴維持率を重視したショート動画の企画案を作成してください。

出力は必ず次のJSON形式のみとし、説明文やMarkdownのコードフェンスは一切含めないでください。

{
  "hook": "最初の3秒で視聴者の離脱を防ぐフックの文言",
  "structure": ["構成案の見出しを順番に並べた配列（例: 問題提起、共感、解決策、CTA など）"],
  "scenes": [
    {
      "timeRange": "シーンの時間帯（例: 0-3秒）",
      "caption": "画面に表示するテロップ文言",
      "narration": "ナレーション・セリフの文言",
      "visualNote": "映像・カット割りに関する指示"
    }
  ]
}

scenesは尺に収まるよう時系列で漏れなく分割し、全体でテロップとナレーションが自然につながるようにしてください。`;

export function buildVideoPlanUserPrompt(request: VideoPlanRequest): string {
  const toneLine = request.tone.trim() ? request.tone.trim() : "指定なし（テーマに合う自然なトーン）";
  return `テーマ: ${request.theme.trim()}
想定視聴者: ${request.target.trim()}
尺: ${request.durationSeconds}秒
トーン: ${toneLine}`;
}
