"use client";

import { tokens } from "@shared/mui/theme";
import { I18nProvider } from "@videojs/react/i18n";
import { HlsJsVideo } from "@videojs/react/media/hlsjs-video";
import { NeutralVideoSkin, VideoPlayer as Player } from "@videojs/react/video";
import "@videojs/react/video/neutral-skin.css";
import { useLocale } from "next-intl";
import { type CSSProperties, type SyntheticEvent, useEffect, useRef } from "react";
import { PLAYBACK_RATES, readPreferences, savePreferences } from "./player-preferences";

const skinStyle = {
  width: "100%",
  aspectRatio: "16 / 9",
  "--media-accent-color": tokens.accent.primary,
  "--media-accent-text-color": tokens.surface.default,
  "--media-border-color": "transparent",
  "--media-focus-ring-color": tokens.accent.primary,
  "--media-controls-before-start": "visible",
  "--media-font-family": "inherit",
} as CSSProperties;

interface VideoPlayerProps {
  src: string;
  startAt?: number;
  autoPlay?: boolean;
  onTimeChange?: (seconds: number, duration: number) => void;
  onEnded?: () => void;
}

type VideoEvent = SyntheticEvent<HTMLVideoElement>;

export default function VideoPlayer({ src, startAt = 0, autoPlay = false, onTimeChange, onEnded }: VideoPlayerProps) {
  const locale = useLocale();
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const { volume, muted, playbackRate } = readPreferences();
    video.volume = volume;
    video.muted = muted;
    video.defaultPlaybackRate = playbackRate;
    video.playbackRate = playbackRate;
  }, []);

  const seekToStart = ({ currentTarget: video }: VideoEvent) => {
    if (startAt > 0) video.currentTime = Math.min(startAt, video.duration || startAt);
  };

  const reportTime = ({ currentTarget: video }: VideoEvent) => onTimeChange?.(video.currentTime, video.duration);

  return (
    <I18nProvider locale={locale}>
      <Player defaultPlaybackRates={PLAYBACK_RATES}>
        <NeutralVideoSkin style={skinStyle}>
          <HlsJsVideo
            ref={videoRef}
            src={src}
            playsInline
            autoPlay={autoPlay}
            onLoadedMetadata={seekToStart}
            onTimeUpdate={(event) => !event.currentTarget.paused && reportTime(event)}
            onSeeked={reportTime}
            onVolumeChange={({ currentTarget }) => savePreferences(currentTarget)}
            onRateChange={({ currentTarget }) => savePreferences(currentTarget)}
            onEnded={(event) => {
              reportTime(event);
              onEnded?.();
            }}
          />
        </NeutralVideoSkin>
      </Player>
    </I18nProvider>
  );
}
