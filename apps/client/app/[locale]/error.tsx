"use client";

import PageNotFound from "@shared/ui/PageNotFound";
import { useEffect } from "react";

export default function Error({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <PageNotFound />;
}
