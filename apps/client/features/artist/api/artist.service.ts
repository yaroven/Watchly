import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import { imageUploadUrlSchema, pageSchema } from "@shared/api/response-schemas";
import {
  Artist,
  ArtistFilmographyItem,
  artistFilmographyItemSchema,
  artistSchema,
  CreateArtistDto,
  GetAllArtistsDto,
  UpdateArtistDto,
} from "../schemas/artist";

const prefix = "artists";

const artistPageSchema = pageSchema(artistSchema);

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

      return parseResponse(
        artistPageSchema,
        await client.get(`/${prefix}`, {
          params: { page, limit, filter: filter.length ? filter : undefined },
          paramsSerializer: { indexes: null },
        }),
      );
    },
  ),

  getById: createOperation(async (client, id: string): Promise<Artist> => {
    return parseResponse(artistSchema, await client.get(`/${prefix}/${id}`));
  }),

  getFilmography: createOperation(async (client, id: string): Promise<ArtistFilmographyItem[]> => {
    return parseResponse(artistFilmographyItemSchema.array(), await client.get(`/${prefix}/${id}/filmography`));
  }),

  create: createOperation(async (client, data: CreateArtistDto): Promise<Artist> => {
    return parseResponse(artistSchema, await client.post(`/${prefix}`, data));
  }),

  update: createOperation(async (client, id: string, data: UpdateArtistDto): Promise<Artist> => {
    return parseResponse(artistSchema, await client.patch(`/${prefix}/${id}`, data));
  }),

  delete: createOperation(async (client, id: string): Promise<void> => {
    await client.delete(`/${prefix}/${id}`);
  }),

  getPhotoUploadUrl: createOperation(async (client, id: string, contentType: string): Promise<{ uploadUrl: string; rawKey: string }> => {
    return parseResponse(imageUploadUrlSchema, await client.post(`/${prefix}/${id}/photo/upload-url`, { contentType }));
  }),

  completePhotoUpload: createOperation(async (client, id: string, rawKey: string): Promise<void> => {
    await client.post(`/${prefix}/${id}/photo/upload-url/complete`, { rawKey });
  }),
};

export default ArtistService;
