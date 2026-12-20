"use client";

import { useRouter } from "@shared/i18n/navigation";
import { useEffect, useTransition } from "react";
import ErrorScreen from "./ErrorScreen";

interface RouteErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
  homeHref?: string;
}

export default function RouteError({ error, reset, homeHref }: RouteErrorProps) {
  const router = useRouter();
  const [isRetrying, startRetry] = useTransition();

  useEffect(() => {
    console.error(error);
  }, [error]);

  const retry = () =>
    startRetry(() => {
      router.refresh();
      reset();
    });

  return <ErrorScreen onRetry={retry} isRetrying={isRetrying} homeHref={homeHref} />;
}
