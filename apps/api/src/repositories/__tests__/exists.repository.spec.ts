import { ArtistRepository } from "../artist.repository";
import { CommentRepository } from "../comment.repository";
import { EpisodeRepository } from "../episode.repository";
import { GenreRepository } from "../genre.repository";
import { SeasonRepository } from "../season.repository";
import { TitleRepository } from "../title.repository";
import { UserRepository } from "../user.repository";

type Exists = { exists(id: string): Promise<boolean> };

const cases: [string, string, (prisma: never) => Exists][] = [
  ["TitleRepository", "title", (prisma) => new TitleRepository(prisma)],
  ["SeasonRepository", "season", (prisma) => new SeasonRepository(prisma)],
  ["EpisodeRepository", "episode", (prisma) => new EpisodeRepository(prisma)],
  ["ArtistRepository", "artist", (prisma) => new ArtistRepository(prisma)],
  ["GenreRepository", "genre", (prisma) => new GenreRepository(prisma)],
  ["UserRepository", "user", (prisma) => new UserRepository(prisma)],
  ["CommentRepository", "comment", (prisma) => new CommentRepository(prisma, {} as never)],
];

describe.each(cases)("%s.exists", (_name, table, build) => {
  const ID = "11111111-1111-4111-8111-111111111111";

  const repositoryOver = (row: { id: string } | null) => {
    const findUnique = jest.fn().mockResolvedValue(row);
    return { findUnique, repository: build({ [table]: { findUnique } } as never) };
  };

  it(`should look the id up in the ${table} table, asking for nothing but the id`, async () => {
    const { findUnique, repository } = repositoryOver({ id: ID });

    await expect(repository.exists(ID)).resolves.toBe(true);
    expect(findUnique).toHaveBeenCalledWith({ where: { id: ID }, select: { id: true } });
  });

  it("should answer false for an id with no row", async () => {
    const { repository } = repositoryOver(null);

    await expect(repository.exists(ID)).resolves.toBe(false);
  });
});
