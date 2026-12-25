"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Today" },
  { href: "/workout", label: "Workout" },
  { href: "/scan", label: "Scan" },
  { href: "/history", label: "History" },
  { href: "/settings", label: "Settings" },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-[#2C323D] bg-[#0F1115]/95 backdrop-blur px-2 py-2"
    >
      <div className="grid grid-cols-5 gap-1">
        {ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`min-h-[48px] rounded-[12px] flex items-center justify-center text-[13px] font-medium transition ${
                active
                  ? "bg-[#1A1E26] text-[#B8F34A] border border-[#2C323D]"
                  : "text-[#A7B0BE] hover:text-[#F5F7FA]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
