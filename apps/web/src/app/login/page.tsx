"use client";

import { BarChart3, Coffee, MapPin, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLogin, useMe, useRegister } from "@/lib/hooks";

const DEMO = { email: "demo@coffeemetrics.app", password: "coffee123" };

const PERKS = [
  { icon: BarChart3, text: "Выручка, заказы и средний чек в реальном времени" },
  { icon: MapPin, text: "Сравнение точек сети и теплокарта загрузки" },
  { icon: Zap, text: "Live-лента заказов и умные инсайты" },
];

export default function LoginPage() {
  const router = useRouter();
  const me = useMe();
  const login = useLogin();
  const register = useRegister();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (me.data) router.replace("/account");
  }, [me.data, router]);

  const pending = login.isPending || register.isPending;

  const submit = (e: React.FormEvent, demo?: boolean) => {
    e.preventDefault();
    setError(null);
    const payload = demo ? DEMO : { email: email.trim(), password };
    const onErr = (err: Error) => setError(err.message);
    const onOk = () => router.replace("/account");
    if (mode === "register" && !demo) {
      register.mutate(
        { ...payload, name: name.trim() },
        { onError: onErr, onSuccess: onOk },
      );
    } else {
      login.mutate(payload, { onError: onErr, onSuccess: onOk });
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-56px)] items-center justify-center p-4 sm:p-8 lg:min-h-screen">
      <Card className="grid w-full max-w-4xl overflow-hidden rounded-3xl border-border/70 shadow-[0_8px_40px_rgba(60,40,20,0.12)] lg:grid-cols-[1.1fr_1fr]">
        {/* Brand panel */}
        <div className="relative hidden flex-col justify-between bg-coffee-950 bg-[radial-gradient(120%_120%_at_0%_0%,#6b3a1a_0%,#2b1a0e_55%,#1c1108_100%)] p-8 text-cream lg:flex">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-brand">
              <Coffee className="size-5 text-white" strokeWidth={2.2} />
            </div>
            <span className="text-[17px] font-semibold tracking-tight">
              CoffeeMetrics
            </span>
          </div>
          <div>
            <h2 className="text-[26px] leading-tight font-semibold">
              Управляйте сетью кофеен из одного окна
            </h2>
            <ul className="mt-6 flex flex-col gap-4">
              {PERKS.map((p) => (
                <li key={p.text} className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                    <p.icon className="size-4.5 text-brand" strokeWidth={2} />
                  </span>
                  <span className="text-sm text-cream/80">{p.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-cream/50">
            Живая демо-витрина: данные обновляются сами собой
          </p>
        </div>

        {/* Form */}
        <div className="p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <div className="flex size-8 items-center justify-center rounded-lg bg-brand">
              <Coffee className="size-4 text-white" strokeWidth={2.2} />
            </div>
            <span className="text-[16px] font-semibold">CoffeeMetrics</span>
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-coffee-950">
            {mode === "login" ? "С возвращением" : "Создать аккаунт"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "login"
              ? "Войдите, чтобы открыть личный кабинет"
              : "Минутка — и личный кабинет ваш"}
          </p>

          <div className="mt-5 flex rounded-full bg-sand p-1">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={`flex-1 rounded-full py-1.5 text-[13px] font-medium transition-colors ${
                  mode === m
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-coffee-600 hover:text-coffee-800"
                }`}
              >
                {m === "login" ? "Вход" : "Регистрация"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-5 flex flex-col gap-3.5">
            {mode === "register" && (
              <div>
                <label
                  htmlFor="name"
                  className="mb-1.5 block text-[13px] font-medium text-coffee-800"
                >
                  Имя
                </label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Алия"
                  required
                  maxLength={60}
                  className="h-10 rounded-xl bg-sand/40"
                />
              </div>
            )}
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-[13px] font-medium text-coffee-800"
              >
                Email
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                maxLength={120}
                className="h-10 rounded-xl bg-sand/40"
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-[13px] font-medium text-coffee-800"
              >
                Пароль
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === "register" ? "Минимум 6 символов" : "Ваш пароль"
                }
                required
                minLength={mode === "register" ? 6 : 1}
                maxLength={72}
                className="h-10 rounded-xl bg-sand/40"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700 dark:bg-destructive/15 dark:text-destructive">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={pending}
              className="mt-1 h-10 rounded-xl bg-brand text-[15px] font-semibold text-white hover:bg-brand-dark"
            >
              {pending
                ? "Секунду…"
                : mode === "login"
                  ? "Войти"
                  : "Зарегистрироваться"}
            </Button>
          </form>

          <div className="mt-5 border-t border-border/60 pt-4">
            <button
              type="button"
              disabled={pending}
              onClick={(e) => submit(e, true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-coffee-400/60 bg-sand/40 px-4 py-2.5 text-[13px] font-medium text-coffee-800 transition-colors hover:bg-sand"
            >
              <Zap className="size-4 text-brand" />
              Демо-вход: {DEMO.email} · {DEMO.password}
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
