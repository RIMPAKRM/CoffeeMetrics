"use client";

import type {
  AuthUser,
  CategoryShare,
  ChangePasswordInput,
  HourlyLoad,
  LiveFeed,
  Location,
  LocationStat,
  LoginInput,
  MenuItemStat,
  OrderListResponse,
  OrdersQuery,
  RegisterInput,
  RevenuePoint,
  Summary,
  TopItem,
  UpdateProfileInput,
} from "@app/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "./api";

export interface MetricsParams {
  period: number;
  locationId?: number;
}

const locKey = (p: MetricsParams) => p.locationId ?? "all";

export function useLocations() {
  return useQuery({
    queryKey: ["locations"],
    queryFn: () => unwrap<Location[]>(api.api.locations.$get()),
    staleTime: Infinity,
  });
}

export function useSummary(p: MetricsParams) {
  return useQuery({
    queryKey: ["summary", p.period, locKey(p)],
    queryFn: () =>
      unwrap<Summary>(
        api.api.metrics.summary.$get({
          query: {
            period: String(p.period),
            locationId: p.locationId ? String(p.locationId) : undefined,
          },
        }),
      ),
  });
}

export function useRevenueDaily(p: MetricsParams) {
  return useQuery({
    queryKey: ["revenue-daily", p.period, locKey(p)],
    queryFn: () =>
      unwrap<RevenuePoint[]>(
        api.api.metrics["revenue-daily"].$get({
          query: {
            period: String(p.period),
            locationId: p.locationId ? String(p.locationId) : undefined,
          },
        }),
      ),
  });
}

export function useTopItems(p: MetricsParams) {
  return useQuery({
    queryKey: ["top-items", p.period, locKey(p)],
    queryFn: () =>
      unwrap<TopItem[]>(
        api.api.metrics["top-items"].$get({
          query: {
            period: String(p.period),
            locationId: p.locationId ? String(p.locationId) : undefined,
          },
        }),
      ),
  });
}

export function useCategories(p: MetricsParams) {
  return useQuery({
    queryKey: ["categories", p.period, locKey(p)],
    queryFn: () =>
      unwrap<CategoryShare[]>(
        api.api.metrics.categories.$get({
          query: {
            period: String(p.period),
            locationId: p.locationId ? String(p.locationId) : undefined,
          },
        }),
      ),
  });
}

export function useHourlyLoad(p: MetricsParams) {
  return useQuery({
    queryKey: ["hourly-load", p.period, locKey(p)],
    queryFn: () =>
      unwrap<HourlyLoad>(
        api.api.metrics["hourly-load"].$get({
          query: {
            period: String(p.period),
            locationId: p.locationId ? String(p.locationId) : undefined,
          },
        }),
      ),
  });
}

export function useLiveFeed(locationId: number | undefined, live: boolean) {
  return useQuery({
    queryKey: ["live", locationId ?? "all"],
    queryFn: () =>
      unwrap<LiveFeed>(
        api.api.orders.live.$get({
          query: {
            period: "90",
            locationId: locationId ? String(locationId) : undefined,
          },
        }),
      ),
    refetchInterval: live ? 10_000 : false,
  });
}

export function useOrders(q: Partial<OrdersQuery>) {
  return useQuery({
    queryKey: ["orders", q],
    queryFn: () =>
      unwrap<OrderListResponse>(
        api.api.orders.$get({
          query: {
            period: String(q.period ?? 90),
            locationId: q.locationId ? String(q.locationId) : undefined,
            status: q.status,
            page: String(q.page ?? 1),
            pageSize: String(q.pageSize ?? 15),
            q: q.q || undefined,
          },
        }),
      ),
    placeholderData: (prev) => prev,
  });
}

export function useMenuStats(p: MetricsParams) {
  return useQuery({
    queryKey: ["menu-stats", p.period, locKey(p)],
    queryFn: () =>
      unwrap<MenuItemStat[]>(
        api.api.menu.stats.$get({
          query: {
            period: String(p.period),
            locationId: p.locationId ? String(p.locationId) : undefined,
          },
        }),
      ),
  });
}

export function useLocationStats(period: number) {
  return useQuery({
    queryKey: ["location-stats", period],
    queryFn: () =>
      unwrap<LocationStat[]>(
        api.api.locations.stats.$get({ query: { period: String(period) } }),
      ),
  });
}

// ---------- Auth ----------

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async (): Promise<AuthUser | null> => {
      const res = await api.api.auth.me.$get();
      if (res.status === 401) return null;
      return unwrap<AuthUser>(res);
    },
    staleTime: 60_000,
  });
}

function useAuthMutation<TInput>(fn: (input: TInput) => Promise<AuthUser>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (user) => qc.setQueryData(["me"], user),
  });
}

export function useLogin() {
  return useAuthMutation((input: LoginInput) =>
    unwrap<AuthUser>(api.api.auth.login.$post({ json: input })),
  );
}

export function useRegister() {
  return useAuthMutation((input: RegisterInput) =>
    unwrap<AuthUser>(api.api.auth.register.$post({ json: input })),
  );
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.api.auth.logout.$post()),
    onSuccess: () => qc.setQueryData(["me"], null),
  });
}

export function useUpdateProfile() {
  return useAuthMutation((input: UpdateProfileInput) =>
    unwrap<AuthUser>(api.api.auth.me.$patch({ json: input })),
  );
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) =>
      unwrap(api.api.auth.password.$post({ json: input })),
  });
}
