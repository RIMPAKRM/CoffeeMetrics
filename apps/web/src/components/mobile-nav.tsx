"use client";

import {
  ClipboardList,
  Coffee,
  LayoutGrid,
  MapPin,
  Moon,
  ShoppingBag,
  Sun,
  UserCircle,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useMe } from "@/lib/hooks";

const NAV = [
  { href: "/", label: "Дашборд", icon: LayoutGrid },
  { href: "/orders", label: "Заказы", icon: ShoppingBag },
  { href: "/menu", label: "Меню", icon: ClipboardList },
  { href: "/locations", label: "Точки", icon: MapPin },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function MobileNav() {
  const pathname = usePathname();
  const me = useMe();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  const user = me.data;

  return (
    <>
      {/* Top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2.5 bg-sidebar px-4 text-white lg:hidden">
        <div className="flex size-8 items-center justify-center rounded-lg bg-sidebar-primary">
          <Coffee
            className="size-4 text-sidebar-primary-foreground"
            strokeWidth={2.2}
          />
        </div>
        <span className="text-[16px] font-semibold tracking-tight">
          CoffeeMetrics
        </span>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            aria-label={dark ? "Светлая тема" : "Тёмная тема"}
            onClick={() => setTheme(dark ? "light" : "dark")}
            className="flex size-10 items-center justify-center rounded-lg text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
          <Link
            href={user ? "/account" : "/login"}
            aria-label={user ? "Личный кабинет" : "Войти"}
            className="flex size-10 items-center justify-center rounded-lg text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            {user ? (
              <span className="flex size-7 items-center justify-center rounded-lg bg-sidebar-primary text-[10px] font-bold text-sidebar-primary-foreground">
                {initials(user.name)}
              </span>
            ) : (
              <UserCircle className="size-5" />
            )}
          </Link>
        </div>
      </header>

      {/* Bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex bg-sidebar pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${
                active ? "text-white" : "text-sidebar-foreground/60"
              }`}
            >
              <Icon
                className={`size-5 ${active ? "text-brand" : ""}`}
                strokeWidth={2}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
