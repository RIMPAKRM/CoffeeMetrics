"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { useEffect, useState } from "react";
import { CommandPalette } from "@/components/command-palette";
import { Toaster } from "@/components/ui/sonner";

/** <lg (1024px): mobile bottom tab bar would hide bottom toasts. */
function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const onChange = () => setMobile(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return mobile;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const mobile = useIsMobile();
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
    >
      <QueryClientProvider client={client}>
        {children}
        <CommandPalette />
        <Toaster
          position={mobile ? "top-right" : "bottom-right"}
          offset={mobile ? { top: 64 } : undefined}
        />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
