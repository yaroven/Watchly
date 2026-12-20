"use client";

import restoreSession from "@shared/api/client/restoreSession";
import { isErrorUnhandled, useWriteErrorStore } from "@shared/api/write-errors";
import { onSignOutElsewhere } from "@shared/lib/session-channel";
import MuiThemeProvider from "@shared/mui/MuiThemeProvider";
import WriteErrorToast from "@shared/ui/WriteErrorToast";
import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { useEffect, useState } from "react";
import TimeZoneSync from "./TimeZoneSync";

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        mutationCache: new MutationCache({
          onError: (error, _variables, _context, mutation) => {
            console.error("[Mutation failed]", mutation.options.mutationKey ?? "", error);
            if (isErrorUnhandled(mutation)) useWriteErrorStore.getState().show(error);
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
          },
        },
      }),
  );

  useEffect(() => {
    void restoreSession();
  }, []);

  useEffect(() => onSignOutElsewhere(() => window.location.reload()), []);

  return (
    <MuiThemeProvider>
      <QueryClientProvider client={queryClient}>
        <NuqsAdapter>
          <TimeZoneSync />
          {children}
          <WriteErrorToast />
        </NuqsAdapter>
      </QueryClientProvider>
    </MuiThemeProvider>
  );
}
