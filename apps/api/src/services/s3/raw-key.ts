import { VideoType } from "../queues/video-transcoder/enums/video-type.enum";
import { RawObjectKind } from "./enums/raw-object-kind.enum";

export interface RawObjectKey {
  kind: RawObjectKind;
  ownerId: string;
  name?: string;
}

const KINDS = new Set<string>(Object.values(RawObjectKind));

const VIDEO_KINDS: Record<VideoType, RawObjectKind> = {
  [VideoType.MOVIE]: RawObjectKind.TITLE_VIDEO,
  [VideoType.EPISODE]: RawObjectKind.EPISODE_VIDEO,
};

export class RawKey {
  private constructor(
    readonly kind: RawObjectKind,
    readonly ownerId: string,
    readonly name?: string,
  ) {}

  static of({ kind, ownerId, name }: RawObjectKey): RawKey {
    if (!ownerId || ownerId.includes("/")) {
      throw new Error(`A raw key needs an owner id without slashes, got "${ownerId}"`);
    }

    return new RawKey(kind, ownerId, name || undefined);
  }

  static ofVideo(ownerId: string, type: VideoType): RawKey {
    return RawKey.of({ kind: VIDEO_KINDS[type], ownerId });
  }

  static parse(key: string): RawKey | null {
    const [kind, ownerId, ...rest] = key.split("/");
    if (!KINDS.has(kind) || !ownerId) return null;

    return new RawKey(kind as RawObjectKind, ownerId, rest.length > 0 ? rest.join("/") : undefined);
  }

  belongsTo(kind: RawObjectKind, ownerId: string): boolean {
    return this.kind === kind && this.ownerId === ownerId;
  }

  toString(): string {
    return this.name ? `${this.kind}/${this.ownerId}/${this.name}` : `${this.kind}/${this.ownerId}`;
  }
}
