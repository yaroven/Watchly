import { Logged } from "@decorators/logged.decorator";
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ImageRepository } from "@repositories/image.repository";
import { randomUUID } from "node:crypto";
import { S3CleanupScheduler } from "../queues/s3-cleanup/s3-cleanup-scheduler.service";
import BucketType from "../s3/enums/bucket-type.enum";
import { RawKey } from "../s3/raw-key";
import { S3Service } from "../s3/s3.service";
import { ImageKind } from "./enums/image-kind.enum";
import { ImageUploadInput, ImageUploadUrl } from "./image.types";
import { IMAGE_TARGETS, imageProfile } from "./utils/image-target.const";

const UPLOAD_URL_TTL_SECONDS = 120;

@Injectable()
export class ImageService {
  constructor(
    private readonly s3Service: S3Service,
    private readonly images: ImageRepository,
    private readonly cleanup: S3CleanupScheduler,
  ) {}

  @Logged({ failedLevel: "warn" })
  async assertUploaded(kind: ImageKind, ownerId: string, rawKey: string): Promise<void> {
    const target = IMAGE_TARGETS[kind];
    const key = RawKey.parse(rawKey);

    if (!key?.name || !key.belongsTo(target.rawKind, ownerId)) {
      throw new BadRequestException(
        `That upload is not a ${target.label.toLowerCase()} image for ${ownerId}`,
      );
    }

    if (!(await this.s3Service.objectExists(rawKey, BucketType.RAW))) {
      throw new BadRequestException("Nothing has been uploaded to that key yet");
    }
  }

  @Logged()
  async createUploadUrl(
    kind: ImageKind,
    ownerId: string,
    { contentType }: ImageUploadInput,
  ): Promise<ImageUploadUrl> {
    const profile = imageProfile(kind);

    if (!profile.allowedUploadTypes.includes(contentType)) {
      throw new BadRequestException(
        `An image must be one of ${profile.allowedUploadTypes.join(", ")}`,
      );
    }

    const rawKey = RawKey.of({
      kind: IMAGE_TARGETS[kind].rawKind,
      ownerId,
      name: randomUUID(),
    }).toString();

    const uploadUrl = await this.s3Service.getUploadPresignedUrl(
      rawKey,
      BucketType.RAW,
      UPLOAD_URL_TTL_SECONDS,
      contentType,
    );

    return { uploadUrl, rawKey, maxBytes: profile.maxUploadBytes };
  }

  buildProcessedKey(kind: ImageKind, ownerId: string, version: string): string {
    return IMAGE_TARGETS[kind].processedKey(ownerId, version);
  }

  @Logged()
  async attachProcessed(kind: ImageKind, ownerId: string, newKey: string): Promise<void> {
    const target = IMAGE_TARGETS[kind];
    const previous = await this.images.readKey(kind, ownerId);

    if (!previous) {
      try {
        await this.s3Service.deleteObject(newKey, BucketType.PROCESSED);
      } catch {
        // @Logged has already logged this failure
      }
      throw new NotFoundException(`${target.label} with id ${ownerId} not found`);
    }

    await this.images.writeKey(kind, ownerId, newKey);

    if (previous.key && previous.key !== newKey) {
      await this.deleteStoredImage(previous.key);
    }
  }

  @Logged()
  async remove(kind: ImageKind, ownerId: string): Promise<void> {
    const stored = await this.images.readKey(kind, ownerId);

    if (!stored?.key) return;

    await this.images.writeKey(kind, ownerId, null);
    await this.deleteStoredImage(stored.key);
  }

  @Logged()
  async deleteStoredImage(key: string | null | undefined): Promise<void> {
    if (!key) return;

    try {
      await this.cleanup.schedule({ bucket: BucketType.PROCESSED, key });
    } catch {
      // @Logged has already logged this failure
    }
  }

  toPublicUrl(key: string | null | undefined): string | null {
    return key ? this.s3Service.getPublicUrl(key, BucketType.PROCESSED) : null;
  }
}
