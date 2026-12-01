"use client";

import type { CategoryShare, HourlyLoad, Summary } from "@app/shared";
import { Crown, Flame, PieChart, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPct } from "@/lib/format";

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

function Insight({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Flame;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-3.5 shadow-[0_1px_3px_rgba(60,40,20,0.06)] sm:p-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft">
        <Icon className="size-4.5 text-brand-dark" strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </p>
        <p className="truncate text-sm font-semibold text-coffee-950">
          {value}
        </p>
        <p className="truncate text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

export function Insights({
  hourly,
  categories,
  summary,
  loading,
}: {
  hourly?: HourlyLoad;
  categories?: CategoryShare[];
  summary?: Summary;
  loading: boolean;
}) {
  if (loading || !hourly || !categories || !summary) {
    return (
      <div>
        <Skeleton className="h-5 w-28" />
        <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[74px] w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const peak = hourly.peak;
  const top = summary.topItem;
  const lead = categories[0];

  return (
    <section>
      <h2 className="flex items-center gap-1.5 text-sm font-semibold text-coffee-950">
        <Sparkles className="size-4 text-brand" />
        Инсайты
      </h2>
      <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
        <Insight
          icon={Flame}
          label="Пик загрузки"
          value={`${WEEKDAYS[peak.dayIdx]} · ${peak.hour}:00`}
          hint={`${peak.value} заказов в этот час`}
        />
        <Insight
          icon={PieChart}
          label="Ведущая категория"
          value={lead?.name ?? "—"}
          hint={
            lead ? `${formatPct(lead.sharePct)} выручки сети` : "нет данных"
          }
        />
        <Insight
          icon={Crown}
          label="Лидер продаж"
          value={top?.name ?? "—"}
          hint={
            top
              ? `${formatPct(top.sharePct)} заказов · ${top.deltaPct >= 0 ? "+" : "−"}${Math.abs(Math.round(top.deltaPct))}% к пред.`
              : "нет данных"
          }
        />
      </div>
    </section>
  );
}
