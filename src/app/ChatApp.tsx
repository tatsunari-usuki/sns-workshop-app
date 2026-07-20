"use client";

import { useState } from "react";
import { roles } from "@/lib/roles";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export default function ChatApp() {
  const [selectedRoleId, setSelectedRoleId] = useState(roles[0].id);
  const [messagesByRole, setMessagesByRole] = useState<Record<string, ChatMessage[]>>({});
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedRole = roles.find((role) => role.id === selectedRoleId)!;
  const messages = messagesByRole[selectedRoleId] ?? [];

  async function handleSend() {
    const content = input.trim();
    if (!content || isSending) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content }];
    setMessagesByRole((prev) => ({ ...prev, [selectedRoleId]: nextMessages }));
    setInput("");
    setIsSending(true);
    setError(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleId: selectedRoleId, messages: nextMessages }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "エラーが発生しました。");
        return;
      }

      setMessagesByRole((prev) => ({
        ...prev,
        [selectedRoleId]: [...nextMessages, { role: "assistant", content: data.reply }],
      }));
    } catch {
      setError("通信に失敗しました。ネットワークを確認してください。");
    } finally {
      setIsSending(false);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col sm:flex-row">
      <aside className="w-full shrink-0 border-b border-black/[.08] p-4 dark:border-white/[.145] sm:h-full sm:w-64 sm:overflow-y-auto sm:border-b-0 sm:border-r">
        <h1 className="mb-4 text-lg font-semibold">SNS運用アシスタント</h1>
        <ul className="flex flex-col gap-1">
          {roles.map((role) => (
            <li key={role.id}>
              <button
                type="button"
                onClick={() => setSelectedRoleId(role.id)}
                className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${
                  role.id === selectedRoleId
                    ? "bg-foreground text-background"
                    : "hover:bg-black/[.04] dark:hover:bg-white/[.08]"
                }`}
              >
                <div className="font-medium">{role.name}</div>
                <div
                  className={`text-xs ${
                    role.id === selectedRoleId
                      ? "text-background/70"
                      : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {role.summary}
                </div>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <main className="flex min-h-0 flex-1 flex-col">
        <div className="border-b border-black/[.08] p-4 dark:border-white/[.145]">
          <div className="font-semibold">{selectedRole.name}</div>
          <div className="text-sm text-zinc-500 dark:text-zinc-400">{selectedRole.summary}</div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {selectedRole.name}に相談してみましょう。メッセージを入力してください。
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {messages.map((message, index) => (
                <li
                  key={index}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${
                      message.role === "user"
                        ? "bg-foreground text-background"
                        : "bg-black/[.04] dark:bg-white/[.08]"
                    }`}
                  >
                    {message.content}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {isSending && (
            <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
              {selectedRole.name}が入力中...
            </p>
          )}
          {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>

        <div className="border-t border-black/[.08] p-4 dark:border-white/[.145]">
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              placeholder={`${selectedRole.name}に相談する内容を入力（Shift+Enterで改行）`}
              className="flex-1 resize-none rounded-lg border border-black/[.08] bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/[.145]"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={isSending || !input.trim()}
              className="h-10 shrink-0 rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-opacity disabled:opacity-40"
            >
              送信
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
