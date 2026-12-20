"use client";

import { useRecordWatch, type WatchSubject } from "@features/watch-progress";
import Box from "@mui/material/Box";
import VideoPlayer from "@shared/ui/VideoPlayer";
import { parseAsInteger, useQueryState } from "nuqs";
import { useEffect, useState } from "react";

interface StreamPlayerProps {
  src: string;
  subject: WatchSubject;
  startAt?: number;
  autoPlay?: boolean;
  onEnded?: () => void;
}

export default function StreamPlayer({ src, subject, startAt, autoPlay, onEnded }: StreamPlayerProps) {
  const [urlTime, setUrlTime] = useQueryState(
    "t",
    parseAsInteger.withDefault(0).withOptions({ shallow: true, history: "replace", throttleMs: 1000, scroll: false }),
  );
  const recordWatch = useRecordWatch(subject);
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
        onTimeChange={(seconds, duration) => {
          void setUrlTime(Math.floor(seconds));
          recordWatch(seconds, duration);
        }}
        onEnded={onEnded}
      />
    </Box>
  );
}
