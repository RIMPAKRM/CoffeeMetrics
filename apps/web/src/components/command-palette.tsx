"use client";

import { Command } from "cmdk";
import {
  ClipboardList,
  Coffee,
  LayoutGrid,
  LogIn,
  LogOut,
  MapPin,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useLocations, useLogout, useMe } from "@/lib/hooks";

const OPEN_EVENT = "cm:palette:open";

/** Opens the palette from anywhere — sidebar button, nav item, etc. */
export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

const PAGES = [
  { href: "/", label: "Дашборд", icon: LayoutGrid },
  { href: "/orders", label: "Заказы", icon: ShoppingBag },
  { href: "/menu", label: "Меню", icon: ClipboardList },
  { href: "/locations", label: "Точки", icon: MapPin },
];

const itemCls =
  "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-coffee-800 select-none data-[selected=true]:bg-sand data-[selected=true]:text-coffee-950";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const me = useMe();
  const logout = useLogout();
  const { data: locations } = useLocations();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  if (!open) return null;

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };
  const dark = resolvedTheme === "dark";

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: click-outside dismiss overlay
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/45 p-4 pt-[14vh] backdrop-blur-[2px]"
      onClick={() => setOpen(false)}
    >
      <Command
        label="Командная палитра"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_70px_rgba(20,10,4,0.45)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-border/70 px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <Command.Input
            autoFocus
            placeholder="Поиск: страницы, точки, действия…"
            className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
          />
          <kbd className="shrink-0 rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
            ESC
          </kbd>
        </div>
        <Command.List className="max-h-[320px] overflow-y-auto p-2">
          <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
            Ничего не найдено
          </Command.Empty>

          <Command.Group
            heading="Навигация"
            className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5"
          >
            {PAGES.map((p) => (
              <Command.Item
                key={p.href}
                value={`${p.label} страница`}
                onSelect={() => go(p.href)}
                className={itemCls}
              >
                <p.icon className="size-4 text-muted-foreground" />
                {p.label}
              </Command.Item>
            ))}
            <Command.Item
              value="личный кабинет аккаунт профиль"
              onSelect={() => go(me.data ? "/account" : "/login")}
              className={itemCls}
            >
              <User className="size-4 text-muted-foreground" />
              {me.data ? "Личный кабинет" : "Войти"}
            </Command.Item>
          </Command.Group>

          {(locations?.length ?? 0) > 0 && (
            <Command.Group
              heading="Дашборд по точке"
              className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5"
            >
              {locations?.map((l) => (
                <Command.Item
                  key={l.id}
                  value={`точка ${l.name} ${l.address}`}
                  onSelect={() => go(`/?loc=${l.id}`)}
                  className={itemCls}
                >
                  <MapPin className="size-4 text-muted-foreground" />
                  {l.name}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {l.address}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          <Command.Group
            heading="Действия"
            className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5"
          >
            <Command.Item
              value="переключить тему тёмная светлая dark light"
              onSelect={() => {
                setTheme(dark ? "light" : "dark");
                setOpen(false);
              }}
              className={itemCls}
            >
              {dark ? (
                <Sun className="size-4 text-muted-foreground" />
              ) : (
                <Moon className="size-4 text-muted-foreground" />
              )}
              {dark ? "Светлая тема" : "Тёмная тема"}
            </Command.Item>
            {me.data ? (
              <Command.Item
                value="выйти выход logout"
                onSelect={() =>
                  logout.mutate(undefined, {
                    onSuccess: () => {
                      setOpen(false);
                      router.push("/login");
                    },
                  })
                }
                className={itemCls}
              >
                <LogOut className="size-4 text-muted-foreground" />
                Выйти из аккаунта
              </Command.Item>
            ) : (
              <Command.Item
                value="войти вход login"
                onSelect={() => go("/login")}
                className={itemCls}
              >
                <LogIn className="size-4 text-muted-foreground" />
                Войти / демо-доступ
              </Command.Item>
            )}
          </Command.Group>
        </Command.List>
        <div className="flex items-center gap-2 border-t border-border/70 px-4 py-2.5 text-[11px] text-muted-foreground">
          <Coffee className="size-3.5" />
          CoffeeMetrics ·
          <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-semibold">
            Ctrl K
          </kbd>
          — открыть/закрыть
        </div>
      </Command>
    </div>
  );
}
