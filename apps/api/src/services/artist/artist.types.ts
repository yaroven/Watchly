export interface ArtistInput {
  name: string;
}

export interface ArtistView {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  name: string;
  photoKey: string | null;
}

export interface ArtistFilmographyItemView {
  titleId: string;
  name: string;
  posterKey: string | null;
  character: string | null;
}

export interface DeletedArtist {
  view: ArtistView;
  stored: { photoKey: string | null };
}
