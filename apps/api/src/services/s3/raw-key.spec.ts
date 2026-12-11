import { VideoType } from "@services/queues/video-transcoder/enums/video-type.enum";
import { RawObjectKind } from "./enums/raw-object-kind.enum";
import { RawKey } from "./raw-key";

const OWNER = "773bca63-f8ca-439f-ab2f-d28c333afa13";

describe("RawKey", () => {
  describe("toString", () => {
    it("puts the kind in front of the owner", () => {
      expect(RawKey.of({ kind: RawObjectKind.TITLE_VIDEO, ownerId: OWNER }).toString()).toBe(
        `title-video/${OWNER}`,
      );
    });

    it("appends the name when the owner can have several objects", () => {
      expect(
        RawKey.of({
          kind: RawObjectKind.USER_AVATAR,
          ownerId: OWNER,
          name: "upload-1",
        }).toString(),
      ).toBe(`user-avatar/${OWNER}/upload-1`);
    });
  });

  describe("of", () => {
    it.each([
      ["an empty owner", ""],
      ["an owner with a slash, which would shift every segment after it", "a/b"],
    ])("refuses %s", (_case, ownerId) => {
      expect(() => RawKey.of({ kind: RawObjectKind.USER_AVATAR, ownerId })).toThrow(
        "without slashes",
      );
    });
  });

  describe("parse", () => {
    it("round-trips a key that carries a name", () => {
      const key = RawKey.of({ kind: RawObjectKind.USER_AVATAR, ownerId: OWNER, name: "upload-1" });

      expect(RawKey.parse(key.toString())).toEqual(key);
    });

    it("round-trips a key that carries no name", () => {
      const key = RawKey.of({ kind: RawObjectKind.EPISODE_VIDEO, ownerId: OWNER });

      expect(RawKey.parse(key.toString())).toEqual(key);
    });

    it.each([
      [RawObjectKind.TITLE_POSTER, "title-poster"],
      [RawObjectKind.SEASON_POSTER, "season-poster"],
      [RawObjectKind.ARTIST_PHOTO, "artist-photo"],
    ])("dispatches %s on its own prefix", (kind, prefix) => {
      const key = RawKey.of({ kind, ownerId: OWNER, name: "upload-1" }).toString();

      expect(key.startsWith(`${prefix}/`)).toBe(true);
      expect(RawKey.parse(key)).toMatchObject({ kind, ownerId: OWNER, name: "upload-1" });
    });

    it("keeps slashes inside the name rather than splitting on them", () => {
      expect(RawKey.parse(`user-avatar/${OWNER}/a/b/c`)).toMatchObject({
        kind: RawObjectKind.USER_AVATAR,
        ownerId: OWNER,
        name: "a/b/c",
      });
    });

    it.each([
      ["an unknown prefix", `something-else/${OWNER}`],
      ["no prefix at all", OWNER],
      ["a prefix with no owner", "user-avatar"],
      ["an empty owner segment", "user-avatar//name"],
      ["an empty key", ""],
    ])("returns null for %s", (_case, key) => {
      expect(RawKey.parse(key)).toBeNull();
    });
  });

  describe("belongsTo", () => {
    const key = RawKey.of({ kind: RawObjectKind.TITLE_POSTER, ownerId: OWNER, name: "u-1" });

    it("accepts its own kind and owner", () => {
      expect(key.belongsTo(RawObjectKind.TITLE_POSTER, OWNER)).toBe(true);
    });

    it("refuses another owner's key of the same kind", () => {
      expect(key.belongsTo(RawObjectKind.TITLE_POSTER, "someone-else")).toBe(false);
    });

    it("refuses the same owner's key of another kind", () => {
      expect(key.belongsTo(RawObjectKind.SEASON_POSTER, OWNER)).toBe(false);
    });
  });

  describe("ofVideo", () => {
    it("distinguishes an episode's upload from a title's", () => {
      expect(RawKey.ofVideo(OWNER, VideoType.EPISODE).toString()).toBe(`episode-video/${OWNER}`);
      expect(RawKey.ofVideo(OWNER, VideoType.MOVIE).toString()).toBe(`title-video/${OWNER}`);
    });

    it("reads back as a video kind owned by that id", () => {
      const key = RawKey.parse(RawKey.ofVideo(OWNER, VideoType.EPISODE).toString());

      expect(key?.belongsTo(RawObjectKind.EPISODE_VIDEO, OWNER)).toBe(true);
    });
  });
});
