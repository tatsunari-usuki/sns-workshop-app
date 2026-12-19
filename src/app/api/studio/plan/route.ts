import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import {
  VIDEO_PLAN_SYSTEM_PROMPT,
  buildVideoPlanUserPrompt,
  isVideoPlan,
  isVideoPlanRequest,
} from "@/lib/videoPlan";

export const runtime = "nodejs";

function extractJson(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  return (fenced ? fenced[1] : trimmed).trim();
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "サーバーにANTHROPIC_API_KEYが設定されていません。" },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "リクエストの形式が不正です。" }, { status: 400 });
  }

  if (!isVideoPlanRequest(body)) {
    return NextResponse.json(
      { error: "theme・target・durationSeconds・toneを指定してください。" },
      { status: 400 },
    );
  }

  const anthropic = new Anthropic({ apiKey });

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 2048,
      system: VIDEO_PLAN_SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildVideoPlanUserPrompt(body) }],
    });

    const textBlock = message.content.find((block) => block.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "AIからの応答を取得できませんでした。" }, { status: 502 });
    }

    const parsed: unknown = JSON.parse(extractJson(textBlock.text));
    if (!isVideoPlan(parsed)) {
      return NextResponse.json({ error: "AIの応答形式が不正でした。再試行してください。" }, { status: 502 });
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Video plan generation error", error);
    return NextResponse.json(
      { error: "企画案の生成に失敗しました。しばらくしてから再試行してください。" },
      { status: 500 },
    );
  }
}
