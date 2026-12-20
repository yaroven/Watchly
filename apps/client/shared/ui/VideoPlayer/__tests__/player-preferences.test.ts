import { describe, expect, it } from "vitest";
import { parsePreferences } from "../player-preferences";

const DEFAULTS = { volume: 1, muted: false, playbackRate: 1 };

describe("parsePreferences", () => {
  it("should read what the player saves", () => {
    const saved = { volume: 0.4, muted: true, playbackRate: 1.5 };

    expect(parsePreferences(JSON.stringify(saved))).toEqual(saved);
  });

  it("should keep the settings the previous player stored", () => {
    const state = { volume: 0.4, isMuted: false, previousVolume: 0.7, playbackRate: 1.25 };

    expect(parsePreferences(JSON.stringify({ state, version: 0 }))).toEqual({ volume: 0.4, muted: false, playbackRate: 1.25 });
  });

  it("should restore the volume from before the previous player was muted", () => {
    const state = { volume: 0, isMuted: true, previousVolume: 0.7, playbackRate: 1 };

    expect(parsePreferences(JSON.stringify({ state, version: 0 }))).toEqual({ volume: 0.7, muted: true, playbackRate: 1 });
  });

  it.each([null, "not json", "{}", JSON.stringify({ volume: 4, muted: false, playbackRate: 1 })])("should fall back on %s", (raw) => {
    expect(parsePreferences(raw)).toEqual(DEFAULTS);
  });
});
