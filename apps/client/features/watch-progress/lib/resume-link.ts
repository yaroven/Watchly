import { APP } from "@shared/lib/routes";
import type { WatchEntry } from "./watch-entries";

export const resumeLink = ({ titleId, episode, position }: WatchEntry) => APP.WATCH(titleId, episode?.id, Math.floor(position));
