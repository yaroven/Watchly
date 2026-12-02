import { Artist, CastCredit, Title } from "@prisma/client";
import { ArtistFilmographyItemView, ArtistView } from "./artist.types";

export const toArtistView = (artist: Artist): ArtistView => ({
  id: artist.id,
  createdAt: artist.createdAt,
  updatedAt: artist.updatedAt,
  name: artist.name,
  photoKey: artist.photoKey,
});

export const toArtistFilmographyItemView = (
  credit: CastCredit & { title: Title },
): ArtistFilmographyItemView => ({
  titleId: credit.title.id,
  name: credit.title.name,
  posterKey: credit.title.posterKey,
  character: credit.character,
});
