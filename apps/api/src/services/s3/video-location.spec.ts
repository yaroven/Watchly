import { VideoType } from "../queues/video-transcoder/enums/video-type.enum";
import { VideoLocation } from "./video-location";

const MOVIE = VideoLocation.movie("title-1");
const EPISODE = VideoLocation.episode("title-1", "season-1", "episode-1");

describe("VideoLocation", () => {
  it("says which kind of video it addresses", () => {
    expect(MOVIE.type).toBe(VideoType.MOVIE);
    expect(EPISODE.type).toBe(VideoType.EPISODE);
  });

  describe("prefix", () => {
    it("addresses a movie by its title id", () => {
      expect(MOVIE.prefix).toBe("videos/title-1/");
    });

    it("nests an episode under its title and season", () => {
      expect(EPISODE.prefix).toBe("videos/title-1/season-1/episode-1/");
    });

    it.each([MOVIE, EPISODE])("ends in a slash, because it names a folder", (location) => {
      expect(location.prefix.endsWith("/")).toBe(true);
    });
  });

  describe("manifestKey", () => {
    it("is the prefix plus the manifest", () => {
      expect(MOVIE.manifestKey).toBe("videos/title-1/master.m3u8");
      expect(EPISODE.manifestKey).toBe("videos/title-1/season-1/episode-1/master.m3u8");
    });

    it("sits under the prefix the cleanup path deletes", () => {
      expect(EPISODE.manifestKey.startsWith(EPISODE.prefix)).toBe(true);
    });
  });

  describe("seasonPrefix", () => {
    it("covers every episode of that season", () => {
      expect(EPISODE.prefix.startsWith(VideoLocation.seasonPrefix("title-1", "season-1"))).toBe(
        true,
      );
    });

    it("does not reach a different season", () => {
      expect(EPISODE.prefix.startsWith(VideoLocation.seasonPrefix("title-1", "season-2"))).toBe(
        false,
      );
    });
  });

  it.each([MOVIE, EPISODE])("agrees with its prefix on the path, for %p", (location) => {
    expect(`videos/${location.path}/`).toBe(location.prefix);
  });

  describe("ofEpisode", () => {
    it("should take the title from the episode's season", () => {
      const location = VideoLocation.ofEpisode({
        id: "e-1",
        seasonId: "s-1",
        season: { titleId: "t-1" },
      });

      expect(location.prefix).toBe("videos/t-1/s-1/e-1/");
    });
  });

  describe("fileKey", () => {
    it("puts a file the transcoder produced under the video's prefix", () => {
      expect(VideoLocation.episode("t-1", "s-1", "e-1").fileKey("720p/segment_003.ts")).toBe(
        "videos/t-1/s-1/e-1/720p/segment_003.ts",
      );
    });

    it("gives the manifest the same key manifestKey does", () => {
      const location = VideoLocation.movie("t-1");

      expect(location.fileKey("master.m3u8")).toBe(location.manifestKey);
    });
  });
});
