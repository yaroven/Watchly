import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Genre } from "../../models/genre.model";
import { GenreRepository } from "../../repositories/genre.repository";
import { GenreService } from "./genre.service";
import { GenreWithTranslations } from "./genre.types";

describe("GenreService", () => {
  const genre = (titles: number) =>
    new Genre(
      { id: "g-1", name: "Action", _count: { titles } } as unknown as GenreWithTranslations,
      "en",
    );

  let service: GenreService;
  let genres: { findOne: jest.Mock; delete: jest.Mock };

  beforeEach(async () => {
    genres = { findOne: jest.fn().mockResolvedValue(genre(0)), delete: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [GenreService, { provide: GenreRepository, useValue: genres }],
    }).compile();

    service = moduleRef.get(GenreService);
  });

  it("deletes a genre no title uses", async () => {
    await service.delete("g-1");

    expect(genres.delete).toHaveBeenCalledWith("g-1");
  });

  it("answers 404 for a genre that does not exist", async () => {
    genres.findOne.mockResolvedValue(null);

    await expect(service.delete("g-1")).rejects.toThrow(NotFoundException);
    expect(genres.delete).not.toHaveBeenCalled();
  });

  it("refuses to delete a genre still assigned to a title", async () => {
    genres.findOne.mockResolvedValue(genre(2));

    await expect(service.delete("g-1")).rejects.toThrow(BadRequestException);
    await expect(service.delete("g-1")).rejects.toThrow("still assigned to 2 title(s)");
    expect(genres.delete).not.toHaveBeenCalled();
  });
});
