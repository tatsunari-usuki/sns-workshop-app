"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "SNS運用アシスタント" },
  { href: "/studio", label: "動画スタジオ" },
] as const;

export default function NavBar() {
  const pathname = usePathname();

  return (
    <nav className="flex shrink-0 gap-1 border-b border-black/[.08] px-4 py-2 dark:border-white/[.145]">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            pathname === item.href
              ? "bg-foreground text-background"
              : "hover:bg-black/[.04] dark:hover:bg-white/[.08]"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
