import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { getRoleById } from "@/lib/roles";
import { encodeStreamEvent } from "@/lib/stream";

export const runtime = "nodejs";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    (record.role === "user" || record.role === "assistant") &&
    typeof record.content === "string"
  );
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

  const { roleId, messages } = (body ?? {}) as {
    roleId?: unknown;
    messages?: unknown;
  };

  if (typeof roleId !== "string") {
    return NextResponse.json({ error: "roleIdが必要です。" }, { status: 400 });
  }

  const role = getRoleById(roleId);
  if (!role) {
    return NextResponse.json({ error: "不明なroleIdです。" }, { status: 400 });
  }

  if (!Array.isArray(messages) || messages.length === 0 || !messages.every(isChatMessage)) {
    return NextResponse.json({ error: "messagesが不正です。" }, { status: 400 });
  }

  const anthropic = new Anthropic({ apiKey });
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const messageStream = anthropic.messages.stream({
          model: "claude-sonnet-4-5",
          max_tokens: 1024,
          system: role.systemPrompt,
          messages: messages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
        });

        messageStream.on("text", (textDelta) => {
          controller.enqueue(encoder.encode(encodeStreamEvent({ type: "delta", text: textDelta })));
        });

        await messageStream.finalMessage();
      } catch (error) {
        console.error("Anthropic API error", error);
        controller.enqueue(
          encoder.encode(
            encodeStreamEvent({
              type: "error",
              message: "AI応答の取得に失敗しました。しばらくしてから再試行してください。",
            }),
          ),
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
