"use client";

import VideoPlayer from "@shared/ui/VideoPlayer";
import { parseAsInteger, useQueryState } from "nuqs";
import { useEffect, useState } from "react";

interface StreamPlayerProps {
  src: string;
  startAt?: number;
  onEnded?: () => void;
}

export default function StreamPlayer({ src, startAt, onEnded }: StreamPlayerProps) {
  const [urlTime, setUrlTime] = useQueryState(
    "t",
    parseAsInteger.withDefault(0).withOptions({ shallow: true, history: "replace", throttleMs: 1000, scroll: false }),
  );
  const [startTime] = useState(() => startAt ?? urlTime);

  useEffect(() => {
    void setUrlTime(startTime > 0 ? startTime : null);
  }, [setUrlTime, startTime]);

  return <VideoPlayer src={src} startAt={startTime} onTimeChange={(seconds) => void setUrlTime(Math.floor(seconds))} onEnded={onEnded} />;
}
