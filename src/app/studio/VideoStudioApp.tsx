"use client";

import { useState } from "react";
import type { VideoPlan } from "@/lib/videoPlan";
import PlanPanel from "./PlanPanel";
import EditorPanel from "./EditorPanel";

type Tab = "plan" | "edit";

export default function VideoStudioApp() {
  const [activeTab, setActiveTab] = useState<Tab>("plan");
  const [plan, setPlan] = useState<VideoPlan | null>(null);

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col">
      <div className="flex shrink-0 gap-1 border-b border-black/[.08] px-4 py-2 dark:border-white/[.145]">
        <button
          type="button"
          onClick={() => setActiveTab("plan")}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            activeTab === "plan"
              ? "bg-foreground text-background"
              : "hover:bg-black/[.04] dark:hover:bg-white/[.08]"
          }`}
        >
          企画
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("edit")}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            activeTab === "edit"
              ? "bg-foreground text-background"
              : "hover:bg-black/[.04] dark:hover:bg-white/[.08]"
          }`}
        >
          編集
        </button>
      </div>

      <div className="flex min-h-0 flex-1" hidden={activeTab !== "plan"}>
        <PlanPanel plan={plan} onPlanGenerated={setPlan} onProceedToEdit={() => setActiveTab("edit")} />
      </div>
      <div className="flex min-h-0 flex-1" hidden={activeTab !== "edit"}>
        <EditorPanel plan={plan} />
      </div>
    </div>
  );
}
