"use client";

import Box from "@mui/material/Box";
import VideoPlayer from "@shared/ui/VideoPlayer";
import { parseAsInteger, useQueryState } from "nuqs";
import { useEffect, useState } from "react";

interface StreamPlayerProps {
  src: string;
  startAt?: number;
  autoPlay?: boolean;
  onEnded?: () => void;
}

export default function StreamPlayer({ src, startAt, autoPlay, onEnded }: StreamPlayerProps) {
  const [urlTime, setUrlTime] = useQueryState(
    "t",
    parseAsInteger.withDefault(0).withOptions({ shallow: true, history: "replace", throttleMs: 1000, scroll: false }),
  );
  const [startTime] = useState(() => startAt ?? urlTime);

  useEffect(() => {
    void setUrlTime(startTime > 0 ? startTime : null);
  }, [setUrlTime, startTime]);

  return (
    <Box sx={{ "--media-border-radius": "20px", padding: "2px", borderRadius: "22px", backgroundColor: "primary.main" }}>
      <VideoPlayer
        src={src}
        startAt={startTime}
        autoPlay={autoPlay}
        onTimeChange={(seconds) => void setUrlTime(Math.floor(seconds))}
        onEnded={onEnded}
      />
    </Box>
  );
}
