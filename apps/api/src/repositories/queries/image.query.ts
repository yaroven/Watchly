import { ImageKind } from "@services/image/enums/image-kind.enum";
import { PrismaService } from "@services/prisma/prisma.service";

type ImageClient = Pick<PrismaService, "title" | "season" | "artist" | "user">;

interface ImageColumn {
  read(client: ImageClient, ownerId: string): Promise<{ key: string | null } | null>;
  write(client: ImageClient, ownerId: string, key: string | null): Promise<void>;
}

const imageQuery: Record<ImageKind, ImageColumn> = {
  [ImageKind.TITLE_POSTER]: {
    read: async (client, id) => {
      const row = await client.title.findUnique({ where: { id }, select: { posterKey: true } });
      return row ? { key: row.posterKey } : null;
    },
    write: async (client, id, key) => {
      await client.title.update({ where: { id }, data: { posterKey: key } });
    },
  },
  [ImageKind.SEASON_POSTER]: {
    read: async (client, id) => {
      const row = await client.season.findUnique({ where: { id }, select: { posterKey: true } });
      return row ? { key: row.posterKey } : null;
    },
    write: async (client, id, key) => {
      await client.season.update({ where: { id }, data: { posterKey: key } });
    },
  },
  [ImageKind.ARTIST_PHOTO]: {
    read: async (client, id) => {
      const row = await client.artist.findUnique({ where: { id }, select: { photoKey: true } });
      return row ? { key: row.photoKey } : null;
    },
    write: async (client, id, key) => {
      await client.artist.update({ where: { id }, data: { photoKey: key } });
    },
  },
  [ImageKind.USER_AVATAR]: {
    read: async (client, id) => {
      const row = await client.user.findUnique({ where: { id }, select: { avatarKey: true } });
      return row ? { key: row.avatarKey } : null;
    },
    write: async (client, id, key) => {
      await client.user.update({ where: { id }, data: { avatarKey: key } });
    },
  },
};

export default imageQuery;
