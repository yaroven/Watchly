import { ArtistService } from "../artist/artist.service";
import { CommentService } from "../comment/comment.service";
import { EpisodeService } from "../episode/episode.service";
import { GenreService } from "../genre/genre.service";
import { SeasonService } from "../season/season.service";
import { TitleService } from "../title/title.service";
import { UserService } from "../user/user.service";

type Exists = { exists(id: string): Promise<boolean> };
type ServiceOver = new (repository: never, ...rest: never[]) => Exists;

const cases: [string, ServiceOver][] = [
  ["TitleService", TitleService as unknown as ServiceOver],
  ["SeasonService", SeasonService as unknown as ServiceOver],
  ["EpisodeService", EpisodeService as unknown as ServiceOver],
  ["ArtistService", ArtistService as unknown as ServiceOver],
  ["GenreService", GenreService as unknown as ServiceOver],
  ["UserService", UserService as unknown as ServiceOver],
  ["CommentService", CommentService as unknown as ServiceOver],
];

describe.each(cases)("%s.exists", (_name, Service) => {
  it.each([true, false])("should answer what its repository says (%s)", async (stored) => {
    const repository = { exists: jest.fn().mockResolvedValue(stored) };
    const service = new Service(repository as never);

    await expect(service.exists("id-1")).resolves.toBe(stored);
    expect(repository.exists).toHaveBeenCalledWith("id-1");
  });
});
