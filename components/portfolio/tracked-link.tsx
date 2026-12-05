"use client";

import type { ComponentProps } from "react";
import { trackAnalytics, type AnalyticsEvent } from "@/lib/portfolio/analytics";

type TrackedLinkProps = ComponentProps<"a"> & {
  analytics: AnalyticsEvent | readonly AnalyticsEvent[] | undefined;
};

export function TrackedLink({ analytics, onClick, onAuxClick, ...props }: TrackedLinkProps) {
  const events = analytics ? [analytics].flat() : [];

  return (
    <a
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && event.button === 0) {
          events.forEach((entry) => trackAnalytics(entry, event.nativeEvent));
        }
      }}
      onAuxClick={(event) => {
        onAuxClick?.(event);
        if (!event.defaultPrevented && event.button === 1) {
          events.forEach((entry) => trackAnalytics(entry, event.nativeEvent));
        }
      }}
    />
  );
}
