import { Injectable } from "@nestjs/common";
import { Logged } from "../decorators/logged.decorator";
import { ImageKind } from "../services/image/enums/image-kind.enum";
import { IMAGE_TARGETS } from "../services/image/utils/image-target.const";
import { PrismaService } from "../services/prisma/prisma.service";

@Injectable()
export class ImageRepository {
  constructor(private readonly prisma: PrismaService) {}

  @Logged()
  async readKey(kind: ImageKind, ownerId: string): Promise<{ key: string | null } | null> {
    return IMAGE_TARGETS[kind].read(this.prisma, ownerId);
  }

  @Logged()
  async writeKey(kind: ImageKind, ownerId: string, key: string | null): Promise<void> {
    await IMAGE_TARGETS[kind].write(this.prisma, ownerId, key);
  }
}
