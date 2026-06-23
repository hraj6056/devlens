"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { useEffect, useState } from "react";
import { PersonaPicker } from "@/src/components/dashboard/persona-picker";
import { runStorageMigration } from "@/src/lib/storage-reset";

/** One-time, version-gated purge of stale local data on a new release (keeps API keys). */
function StorageMigration() {
  useEffect(() => {
    // Synchronous purge + version bump → reload immediately on mount (before the user
    // can interact), not several seconds later mid-interaction (that closed open Selects).
    if (runStorageMigration()) window.location.reload();
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <StorageMigration />
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
      <PersonaPicker />
    </ThemeProvider>
  );
}
