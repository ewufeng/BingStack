"use client";

import { useEffect, useState } from "react";
import { formatRelativeTime } from "../../lib/format-relative-time";

type RelativeTimeProps = {
  createdAt: string;
};

export default function RelativeTime({ createdAt }: RelativeTimeProps) {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const updateLabel = () => setLabel(formatRelativeTime(createdAt, Date.now()));
    updateLabel();

    const intervalId = window.setInterval(updateLabel, 60_000);
    return () => window.clearInterval(intervalId);
  }, [createdAt]);

  return <time dateTime={createdAt}>{label ?? "…"}</time>;
}
