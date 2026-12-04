"use client";

import { format, formatDistanceToNow } from "date-fns";
import { useEffect, useState } from "react";
import { useMounted } from "@/hooks/use-mounted";

type DateLike = Date | string | number;

/**
 * Times are written in the browser only: the server's clock and time zone
 * differ from the visitor's, which would break hydration.
 */
export function TimeAgo({ date }: { date: DateLike }) {
  const mounted = useMounted();
  const [, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(timer);
  }, []);

  const d = new Date(date);
  return (
    <time
      dateTime={d.toISOString()}
      title={mounted ? format(d, "PPpp") : undefined}
    >
      {mounted ? formatDistanceToNow(d, { addSuffix: true }) : "…"}
    </time>
  );
}

export function LocalTime({
  date,
  pattern = "MMM d, HH:mm:ss",
}: {
  date: DateLike;
  pattern?: string;
}) {
  const mounted = useMounted();
  const d = new Date(date);
  return (
    <time dateTime={d.toISOString()}>{mounted ? format(d, pattern) : "…"}</time>
  );
}
