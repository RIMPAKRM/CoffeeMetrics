"use client";

import {
  BadgeCheck,
  CalendarDays,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatInt, formatTengeCompact } from "@/lib/format";
import {
  useChangePassword,
  useLocationStats,
  useLocations,
  useLogout,
  useMe,
  useUpdateProfile,
} from "@/lib/hooks";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function daysSince(iso: string): number {
  return Math.max(1, Math.ceil((Date.now() - Date.parse(iso)) / 86_400_000));
}

export default function AccountPage() {
  const router = useRouter();
  const me = useMe();
  const locations = useLocations();
  const locStats = useLocationStats(30);
  const updateProfile = useUpdateProfile();
  const changePassword = useChangePassword();
  const logout = useLogout();

  const [name, setName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);

  useEffect(() => {
    if (me.isSuccess && !me.data) router.replace("/login");
  }, [me.isSuccess, me.data, router]);

  useEffect(() => {
    if (me.data) setName(me.data.name);
  }, [me.data]);

  const user = me.data;
  const favLoc = locations.data?.find((l) => l.id === user?.favoriteLocationId);
  const favStats = locStats.data?.find(
    (s) => s.location.id === user?.favoriteLocationId,
  );

  if (me.isPending || !user) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="mt-6 h-64 w-full max-w-3xl rounded-2xl" />
      </div>
    );
  }

  const nameDirty = name.trim() !== "" && name.trim() !== user.name;

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-coffee-950 sm:text-[28px]">
          Личный кабинет
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Профиль, избранная точка и настройки безопасности
        </p>
      </header>

      <div className="mt-4 grid items-start gap-4 sm:mt-6 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
          {/* Profile */}
          <Card className="rounded-2xl border-border/70 p-4 shadow-[0_1px_3px_rgba(60,40,20,0.06)] sm:p-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-brand text-xl font-bold text-white">
                {initials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-semibold text-coffee-950">
                    {user.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-dark">
                    <BadgeCheck className="size-3.5" /> Управляющий сетью
                  </span>
                </div>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <label
                  htmlFor="acc-name"
                  className="mb-1.5 block text-[13px] font-medium text-coffee-800"
                >
                  Отображаемое имя
                </label>
                <Input
                  id="acc-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  className="h-10 rounded-xl bg-sand/40"
                />
              </div>
              <Button
                disabled={!nameDirty || updateProfile.isPending}
                onClick={() =>
                  updateProfile.mutate(
                    { name: name.trim() },
                    { onSuccess: () => toast.success("Имя обновлено") },
                  )
                }
                className="h-10 rounded-xl bg-brand px-5 font-semibold text-white hover:bg-brand-dark"
              >
                Сохранить
              </Button>
            </div>
          </Card>

          {/* Favorite location */}
          <Card className="rounded-2xl border-border/70 p-4 shadow-[0_1px_3px_rgba(60,40,20,0.06)] sm:p-6">
            <div className="flex items-center gap-2">
              <Heart className="size-4.5 text-brand" />
              <h3 className="text-[15px] font-semibold text-coffee-950">
                Избранная точка
              </h3>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Дашборд будет открываться сразу по ней
            </p>
            <Select
              value={
                user.favoriteLocationId
                  ? String(user.favoriteLocationId)
                  : "all"
              }
              onValueChange={(v) =>
                updateProfile.mutate(
                  { favoriteLocationId: v === "all" ? null : Number(v) },
                  {
                    onSuccess: () => toast.success("Избранная точка сохранена"),
                    onError: (e) => toast.error(e.message),
                  },
                )
              }
            >
              <SelectTrigger className="mt-3 h-10 w-full max-w-xs rounded-xl bg-sand/40">
                <SelectValue placeholder="Не выбрана" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Не выбрана</SelectItem>
                {(locations.data ?? []).map((l) => (
                  <SelectItem key={l.id} value={String(l.id)}>
                    {l.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {favLoc && (
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-sand/70 p-3">
                  <p className="text-[11px] text-muted-foreground">
                    Заказы · 30 дн
                  </p>
                  <p className="mt-0.5 text-lg font-semibold text-coffee-950">
                    {favStats ? formatInt(favStats.orders) : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-sand/70 p-3">
                  <p className="text-[11px] text-muted-foreground">
                    Выручка · 30 дн
                  </p>
                  <p className="mt-0.5 text-lg font-semibold text-coffee-950">
                    {favStats ? formatTengeCompact(favStats.revenue) : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-sand/70 p-3">
                  <p className="text-[11px] text-muted-foreground">
                    Средний чек
                  </p>
                  <p className="mt-0.5 text-lg font-semibold text-coffee-950">
                    {favStats ? formatTengeCompact(favStats.avgCheck) : "—"}
                  </p>
                </div>
              </div>
            )}
            {favLoc && (
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="size-3.5" /> {favLoc.address} · открыта до{" "}
                {favLoc.openUntil}
              </p>
            )}
          </Card>

          {/* Password */}
          <Card className="rounded-2xl border-border/70 p-4 shadow-[0_1px_3px_rgba(60,40,20,0.06)] sm:p-6">
            <div className="flex items-center gap-2">
              <KeyRound className="size-4.5 text-brand" />
              <h3 className="text-[15px] font-semibold text-coffee-950">
                Смена пароля
              </h3>
            </div>
            <form
              className="mt-4 grid gap-3.5 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                setPwError(null);
                changePassword.mutate(
                  { currentPassword, newPassword },
                  {
                    onSuccess: () => {
                      setCurrentPassword("");
                      setNewPassword("");
                      toast.success("Пароль обновлён");
                    },
                    onError: (err) => setPwError(err.message),
                  },
                );
              }}
            >
              <div>
                <label
                  htmlFor="pw-current"
                  className="mb-1.5 block text-[13px] font-medium text-coffee-800"
                >
                  Текущий пароль
                </label>
                <Input
                  id="pw-current"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className="h-10 rounded-xl bg-sand/40"
                />
              </div>
              <div>
                <label
                  htmlFor="pw-new"
                  className="mb-1.5 block text-[13px] font-medium text-coffee-800"
                >
                  Новый пароль
                </label>
                <Input
                  id="pw-new"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  maxLength={72}
                  placeholder="Минимум 6 символов"
                  className="h-10 rounded-xl bg-sand/40"
                />
              </div>
              {pwError && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700 sm:col-span-2 dark:bg-destructive/15 dark:text-destructive">
                  {pwError}
                </p>
              )}
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  variant="outline"
                  disabled={changePassword.isPending}
                  className="h-10 rounded-xl border-border px-5 font-semibold"
                >
                  {changePassword.isPending ? "Секунду…" : "Обновить пароль"}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Side column */}
        <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
          <Card className="rounded-2xl border-border/70 p-4 shadow-[0_1px_3px_rgba(60,40,20,0.06)] sm:p-5">
            <h3 className="text-[15px] font-semibold text-coffee-950">
              Аккаунт
            </h3>
            <ul className="mt-3 flex flex-col gap-3 text-sm">
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <CalendarDays className="size-4" /> В системе
                </span>
                <span className="font-medium text-coffee-950">
                  {daysSince(user.createdAt)} дн.
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="size-4" /> Избранная точка
                </span>
                <span className="font-medium text-coffee-950">
                  {favLoc?.name ?? "—"}
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <BadgeCheck className="size-4" /> Тариф
                </span>
                <span className="font-medium text-coffee-950">Business</span>
              </li>
            </ul>
          </Card>

          <Card className="rounded-2xl border-border/70 p-4 shadow-[0_1px_3px_rgba(60,40,20,0.06)] sm:p-5">
            <h3 className="text-[15px] font-semibold text-coffee-950">
              Сессия
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Сеанс действует 30 дней
            </p>
            <Button
              variant="outline"
              disabled={logout.isPending}
              onClick={() =>
                logout.mutate(undefined, {
                  onSuccess: () => router.replace("/login"),
                })
              }
              className="mt-3 h-10 w-full rounded-xl border-border font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-destructive/15"
            >
              <LogOut className="size-4" /> Выйти из аккаунта
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
