"use client";

import {
  ClipboardList,
  Coffee,
  Command,
  LayoutGrid,
  LogIn,
  LogOut,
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
import { openCommandPalette } from "@/components/command-palette";
import { useLocations, useLogout, useMe } from "@/lib/hooks";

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

const iconBtn =
  "flex size-8 shrink-0 items-center justify-center rounded-lg text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";

export function AppSidebar() {
  const pathname = usePathname();
  const { data: locations } = useLocations();
  const me = useMe();
  const logout = useLogout();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  const user = me.data;

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
      <div className="flex items-center gap-2.5 px-5 pt-6 pb-8">
        <div className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary">
          <Coffee
            className="size-5 text-sidebar-primary-foreground"
            strokeWidth={2.2}
          />
        </div>
        <span className="text-[17px] font-semibold tracking-tight text-white">
          CoffeeMetrics
        </span>
      </div>

      <nav className="flex flex-col gap-1 px-3">
        {NAV.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
              }`}
            >
              <Icon className="size-[18px]" strokeWidth={2} />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={openCommandPalette}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        >
          <Command className="size-[18px]" strokeWidth={2} />
          Поиск
          <kbd className="ml-auto rounded-md border border-sidebar-border px-1.5 py-0.5 text-[10px] font-semibold text-sidebar-foreground/60">
            Ctrl K
          </kbd>
        </button>
      </nav>

      <div className="mx-4 mt-auto mb-4 rounded-xl bg-sidebar-accent/50 p-4">
        <p className="mb-3 text-xs font-medium tracking-wide text-sidebar-foreground/60 uppercase">
          Точки сети
        </p>
        <ul className="flex flex-col gap-2.5">
          {(locations ?? []).map((loc) => (
            <li
              key={loc.id}
              className="flex items-baseline justify-between text-sm"
            >
              <span className="text-sidebar-foreground">{loc.name}</span>
              <span className="text-xs text-sidebar-foreground/60">
                до {loc.openUntil}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-sidebar-border px-3 py-3">
        <div className="flex items-center gap-1.5">
          {user ? (
            <Link
              href="/account"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-sidebar-accent/60"
              title="Личный кабинет"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-[11px] font-bold text-sidebar-primary-foreground">
                {initials(user.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] leading-tight font-medium text-sidebar-accent-foreground">
                  {user.name}
                </span>
                <span className="block truncate text-[11px] leading-tight text-sidebar-foreground/60">
                  {user.email}
                </span>
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-[13px] font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
            >
              {me.isPending ? (
                <UserCircle className="size-8 shrink-0 text-sidebar-foreground/50" />
              ) : (
                <LogIn className="size-8 shrink-0 rounded-lg border border-sidebar-border p-1.5" />
              )}
              Войти
            </Link>
          )}
          <button
            type="button"
            aria-label={dark ? "Светлая тема" : "Тёмная тема"}
            onClick={() => setTheme(dark ? "light" : "dark")}
            className={iconBtn}
          >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          {user && (
            <button
              type="button"
              aria-label="Выйти"
              title="Выйти"
              onClick={() => logout.mutate()}
              className={iconBtn}
            >
              <LogOut className="size-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
