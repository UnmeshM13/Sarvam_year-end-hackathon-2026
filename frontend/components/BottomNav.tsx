"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "./LanguageProvider";

export function BottomNav() {
  const pathname = usePathname();
  const { copy } = useLanguage();

  const items = [
    { href: "/", label: copy.nav.today },
    { href: "/workout", label: copy.nav.workout },
    { href: "/scan", label: copy.nav.scan },
    { href: "/history", label: copy.nav.history },
    { href: "/settings", label: copy.nav.settings },
  ];

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-border bg-bg-deep px-2 py-2"
    >
      <div className="grid grid-cols-5 gap-1">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`min-h-[48px] rounded-[12px] flex items-center justify-center px-1 text-center text-[12px] font-semibold transition ${
                active
                  ? "bg-primary-soft text-primary border border-primary/50"
                  : "text-subtle hover:text-foreground"
              }`}
            >
              <span className="truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
