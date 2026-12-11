import { Artist as PrismaArtist } from "@prisma/client";
import { Artist } from "../artist.model";

describe("Artist", () => {
  const row: PrismaArtist = {
    id: "a-1",
    createdAt: new Date(0),
    updatedAt: new Date(1),
    name: "Keanu Reeves",
    photoKey: "posters/artists/a-1/v1.webp",
  };

  it("should carry the row's fields across", () => {
    expect({ ...new Artist(row) }).toEqual(row);
  });

  it("should carry only the fields it names, so a column added later never reaches a response", () => {
    const widened = { ...row, internalNote: "not for the api" } as PrismaArtist;

    expect(new Artist(widened)).not.toHaveProperty("internalNote");
  });

  it("should answer the same artist with no photo, leaving the original untouched", () => {
    const artist = new Artist(row);

    expect({ ...artist.withoutPhoto() }).toEqual({ ...row, photoKey: null });
    expect(artist.photoKey).toBe(row.photoKey);
  });

  it("should answer the photo as a url in place of the stored key", () => {
    const published = new Artist(row).withPublicUrls((key) =>
      key ? `https://cdn.test/${key}` : null,
    );

    expect(published).not.toBeInstanceOf(Artist);
    expect({ ...published }).toEqual({
      id: row.id,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      name: row.name,
      photoUrl: "https://cdn.test/posters/artists/a-1/v1.webp",
    });
    expect(published).not.toHaveProperty("photoKey");
  });

  it("should answer a null url for an artist with no photo", () => {
    const toUrl = jest.fn((key: string | null | undefined) => (key ? "https://cdn.test/x" : null));

    expect(new Artist(row).withoutPhoto().withPublicUrls(toUrl).photoUrl).toBeNull();
    expect(toUrl).toHaveBeenCalledWith(null);
  });
});
