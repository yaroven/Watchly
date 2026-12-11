import { VideoType } from "../queues/video-transcoder/enums/video-type.enum";
import type { EpisodeVideoOwner } from "../video/video.types";

export const VIDEO_ROOT = "videos";
export const VIDEO_MANIFEST_FILE = "master.m3u8";

export class VideoLocation {
  private constructor(
    readonly type: VideoType,
    readonly titleId: string,
    readonly seasonId?: string,
    readonly episodeId?: string,
  ) {}

  static movie(titleId: string): VideoLocation {
    return new VideoLocation(VideoType.MOVIE, titleId);
  }

  static episode(titleId: string, seasonId: string, episodeId: string): VideoLocation {
    return new VideoLocation(VideoType.EPISODE, titleId, seasonId, episodeId);
  }

  static ofEpisode(episode: EpisodeVideoOwner): VideoLocation {
    return VideoLocation.episode(episode.season.titleId, episode.seasonId, episode.id);
  }

  static seasonPrefix(titleId: string, seasonId: string): string {
    return `${VIDEO_ROOT}/${titleId}/${seasonId}/`;
  }

  get path(): string {
    return this.type === VideoType.EPISODE
      ? `${this.titleId}/${this.seasonId}/${this.episodeId}`
      : this.titleId;
  }

  get prefix(): string {
    return `${VIDEO_ROOT}/${this.path}/`;
  }

  get manifestKey(): string {
    return this.fileKey(VIDEO_MANIFEST_FILE);
  }

  fileKey(file: string): string {
    return `${this.prefix}${file}`;
  }
}
