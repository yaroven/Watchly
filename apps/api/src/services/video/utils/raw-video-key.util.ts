import { VideoType } from "@services/queues/video-transcoder/enums/video-type.enum";
import { RawObjectKind } from "@services/s3/enums/raw-object-kind.enum";
import { RawKey } from "@services/s3/raw-key";

const RAW_KINDS: Record<VideoType, RawObjectKind> = {
  [VideoType.MOVIE]: RawObjectKind.TITLE_VIDEO,
  [VideoType.EPISODE]: RawObjectKind.EPISODE_VIDEO,
};

export function rawVideoKey(id: string, type: VideoType): string {
  return RawKey.of({ kind: RAW_KINDS[type], ownerId: id }).toString();
}
