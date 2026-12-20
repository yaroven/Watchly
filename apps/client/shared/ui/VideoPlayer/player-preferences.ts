import { z } from "zod";

export const PLAYBACK_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

const STORAGE_KEY = "watchly-player-settings";

export interface PlayerPreferences {
  volume: number;
  muted: boolean;
  playbackRate: number;
}

const DEFAULT_PREFERENCES: PlayerPreferences = { volume: 1, muted: false, playbackRate: 1 };

const volumeSchema = z.number().min(0).max(1);
const playbackRateSchema = z.number().refine((rate) => PLAYBACK_RATES.includes(rate));

const preferencesSchema = z.object({ volume: volumeSchema, muted: z.boolean(), playbackRate: playbackRateSchema });

const legacyPreferencesSchema = z
  .object({
    state: z.object({ volume: volumeSchema, isMuted: z.boolean(), previousVolume: volumeSchema, playbackRate: playbackRateSchema }),
  })
  .transform(({ state }) => ({
    volume: state.isMuted ? state.previousVolume : state.volume,
    muted: state.isMuted,
    playbackRate: state.playbackRate,
  }));

export function parsePreferences(raw: string | null): PlayerPreferences {
  try {
    return z.union([preferencesSchema, legacyPreferencesSchema]).parse(JSON.parse(raw ?? "null"));
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function readPreferences(): PlayerPreferences {
  try {
    return parsePreferences(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences({ volume, muted, playbackRate }: PlayerPreferences) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ volume, muted, playbackRate }));
  } catch {
    return;
  }
}
