import { VideoType } from "@services/queues/video-transcoder/enums/video-type.enum";
import { RawObjectKind } from "@services/s3/enums/raw-object-kind.enum";
import { RawKey } from "@services/s3/raw-key";
import { rawVideoKey } from "./raw-video-key.util";

const OWNER = "773bca63-f8ca-439f-ab2f-d28c333afa13";

describe("raw video key", () => {
  describe("rawVideoKey", () => {
    it("distinguishes an episode from a title", () => {
      expect(rawVideoKey(OWNER, VideoType.EPISODE)).toBe(`episode-video/${OWNER}`);
      expect(rawVideoKey(OWNER, VideoType.MOVIE)).toBe(`title-video/${OWNER}`);
    });

    it("produces keys RawKey reads back as a video kind", () => {
      expect(RawKey.parse(rawVideoKey(OWNER, VideoType.EPISODE))?.kind).toBe(
        RawObjectKind.EPISODE_VIDEO,
      );
    });
  });
});
