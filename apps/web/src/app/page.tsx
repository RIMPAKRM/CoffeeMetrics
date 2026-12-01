"use client";

import type { Period } from "@app/shared";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { CategoryDonut } from "@/components/dashboard/category-donut";
import {
  LiveToggle,
  LocationSelect,
  PeriodSelector,
} from "@/components/dashboard/controls";
import { HourlyHeatmap } from "@/components/dashboard/hourly-heatmap";
import { Insights } from "@/components/dashboard/insights";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { LiveOrders } from "@/components/dashboard/live-orders";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { TopItems } from "@/components/dashboard/top-items";
import { formatRange } from "@/lib/format";
import {
  useCategories,
  useHourlyLoad,
  useLiveFeed,
  useLocations,
  useMe,
  useRevenueDaily,
  useSummary,
  useTopItems,
} from "@/lib/hooks";

function Dashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const me = useMe();

  const [period, setPeriod] = useState<Period>(90);
  const [live, setLive] = useState(true);

  // Selected location lives in the URL (?loc=) — shareable + palette can jump here
  const locParam = searchParams.get("loc");
  const locationId = locParam ? Number(locParam) : undefined;
  const setLocationId = (id: number | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (id) params.set("loc", String(id));
    else params.delete("loc");
    const qs = params.toString();
    router.replace(qs ? `/?${qs}` : "/", { scroll: false });
  };

  // One-time default: user's favorite location
  const favApplied = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: one-shot apply, setLocationId always reads current searchParams
  useEffect(() => {
    if (favApplied.current || !me.isSuccess) return;
    favApplied.current = true;
    const fav = me.data?.favoriteLocationId;
    if (fav && !searchParams.get("loc")) setLocationId(fav);
  }, [me.isSuccess, me.data, searchParams]);

  const params = { period, locationId };
  const locations = useLocations();
  const summary = useSummary(params);
  const revenue = useRevenueDaily(params);
  const topItems = useTopItems(params);
  const categories = useCategories(params);
  const hourly = useHourlyLoad(params);
  const feed = useLiveFeed(locationId, live);

  const locationName = locationId
    ? (locations.data?.find((l) => l.id === locationId)?.name ?? "—")
    : null;

  const subtitle = summary.data
    ? `${formatRange(summary.data.rangeStart, summary.data.rangeEnd)} · ${locationName ? `точка «${locationName}»` : "все точки"}`
    : "Загрузка данных…";

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-coffee-950 sm:text-[28px]">
            Дашборд
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PeriodSelector value={period} onChange={setPeriod} />
          <LocationSelect value={locationId} onChange={setLocationId} />
          <LiveToggle live={live} onChange={setLive} />
        </div>
      </header>

      <div className="mt-4 grid items-start gap-4 sm:mt-6 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
        <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
          <KpiCards summary={summary.data} loading={summary.isPending} />
          <Insights
            hourly={hourly.data}
            categories={categories.data}
            summary={summary.data}
            loading={
              hourly.isPending || categories.isPending || summary.isPending
            }
          />
          <RevenueChart
            points={revenue.data}
            summary={summary.data}
            loading={revenue.isPending}
          />
          <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
            <TopItems items={topItems.data} loading={topItems.isPending} />
            <CategoryDonut
              categories={categories.data}
              totalRevenue={summary.data?.revenue ?? 0}
              loading={categories.isPending}
            />
          </div>
          <HourlyHeatmap data={hourly.data} loading={hourly.isPending} />
        </div>
        <LiveOrders feed={feed.data} live={live} loading={feed.isPending} />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <Dashboard />
    </Suspense>
  );
}
