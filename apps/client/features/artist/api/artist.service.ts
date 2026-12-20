import { parseApiDate } from "@/shared/lib/parse-api-date";
import { createOperation } from "@shared/api/client";
import { Artist, ArtistFilmographyItem, CreateArtistDto, GetAllArtistsDto, UpdateArtistDto } from "../schemas/artist";

const prefix = "artists";

interface ApiArtist extends Omit<Artist, "createdAt" | "updatedAt"> {
  createdAt: string;
  updatedAt: string;
}

const mapArtist = (artist: ApiArtist): Artist => ({
  ...artist,
  createdAt: parseApiDate(artist.createdAt),
  updatedAt: parseApiDate(artist.updatedAt),
});

const ArtistService = {
  getAll: createOperation(
    async (
      client,
      { page = 1, limit = 20, searchString = "" }: GetAllArtistsDto = {},
    ): Promise<{
      items: Artist[];
      totalCount: number;
    }> => {
      const filter: string[] = [];
      if (searchString) filter.push(`name:like:${searchString}`);

      const { data } = await client.get<{ items: ApiArtist[]; totalCount: number }>(`/${prefix}`, {
        params: { page, limit, filter: filter.length ? filter : undefined },
        paramsSerializer: { indexes: null },
      });
      return {
        ...data,
        items: data.items.map(mapArtist),
      };
    },
  ),

  getById: createOperation(async (client, id: string): Promise<Artist> => {
    const { data } = await client.get<ApiArtist>(`/${prefix}/${id}`);
    return mapArtist(data);
  }),

  getFilmography: createOperation(async (client, id: string): Promise<ArtistFilmographyItem[]> => {
    const { data } = await client.get<ArtistFilmographyItem[]>(`/${prefix}/${id}/filmography`);
    return data;
  }),

  create: createOperation(async (client, data: CreateArtistDto): Promise<Artist> => {
    const { data: artist } = await client.post<ApiArtist>(`/${prefix}`, data);
    return mapArtist(artist);
  }),

  update: createOperation(async (client, id: string, data: UpdateArtistDto): Promise<Artist> => {
    const { data: artist } = await client.patch<ApiArtist>(`/${prefix}/${id}`, data);
    return mapArtist(artist);
  }),

  delete: createOperation(async (client, id: string): Promise<void> => {
    await client.delete(`/${prefix}/${id}`);
  }),

  getPhotoUploadUrl: createOperation(async (client, id: string, contentType: string): Promise<{ uploadUrl: string; rawKey: string }> => {
    const { data } = await client.post<{ uploadUrl: string; rawKey: string }>(`/${prefix}/${id}/photo/upload-url`, { contentType });
    return data;
  }),

  completePhotoUpload: createOperation(async (client, id: string, rawKey: string): Promise<void> => {
    await client.post(`/${prefix}/${id}/photo/upload-url/complete`, { rawKey });
  }),
};

export default ArtistService;
