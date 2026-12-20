"use client";

import { ADMIN } from "@shared/lib/routes";
import { RouteError } from "@shared/ui/ErrorScreen";
import type { ComponentProps } from "react";

export default function AdminError(props: ComponentProps<typeof RouteError>) {
  return <RouteError {...props} homeHref={ADMIN.DASHBOARD} />;
}
