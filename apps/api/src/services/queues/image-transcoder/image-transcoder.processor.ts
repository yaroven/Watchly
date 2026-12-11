import { JobContext } from "@decorators/job-context.decorator";
import { Logged } from "@decorators/logged.decorator";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { ImageService } from "@services/image/image.service";
import { imageProfile } from "@services/image/utils/image-target.const";
import BucketType from "@services/s3/enums/bucket-type.enum";
import { RawKey } from "@services/s3/raw-key";
import { S3Service } from "@services/s3/s3.service";
import { Job } from "bullmq";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Histogram } from "prom-client";
import withWorkDir from "../utils/work-dir.util";
import { IMAGE_TRANSCODE_QUEUE_NAME, TranscodeImageJob } from "./image-transcode-queue.options";
import { ImageTranscoderService } from "./image-transcoder.service";
import streamToFile from "./utils/stream-to-file.util";

const duration = new Histogram({
  name: "image_transcode_duration_seconds",
  help: "Time spent converting one image, by outcome",
  labelNames: ["kind", "outcome"],
  buckets: [0.25, 0.5, 1, 2.5, 5, 10, 30],
});

const sizeRatio = new Histogram({
  name: "image_size_ratio",
  help: "Converted size over original size; lower is a better conversion",
  labelNames: ["kind"],
  buckets: [0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1],
});

@Processor(IMAGE_TRANSCODE_QUEUE_NAME, {
  concurrency: Number(process.env.IMAGE_TRANSCODE_CONCURRENCY) || 4,
})
export class ImageTranscoderProcessor extends WorkerHost {
  constructor(
    private readonly s3Service: S3Service,
    private readonly transcoder: ImageTranscoderService,
    private readonly images: ImageService,
  ) {
    super();
  }

  @JobContext()
  @Logged()
  async process(job: Job<TranscodeImageJob>): Promise<{ key: string }> {
    return withWorkDir(`image-${job.data.kind}`, (workDir) => this.convert(job, workDir));
  }

  @Logged()
  private async convert(job: Job<TranscodeImageJob>, workDir: string): Promise<{ key: string }> {
    const { kind, ownerId, rawKey } = job.data;
    const profile = imageProfile(kind);
    const stop = duration.startTimer({ kind });

    let uploadedKey: string | undefined;

    try {
      const version = RawKey.parse(rawKey)?.name;
      if (!version) throw new Error(`Raw key ${rawKey} names no upload to version the image by`);

      const originalPath = path.join(workDir, "original");
      const convertedPath = path.join(workDir, `converted.${profile.format}`);

      await streamToFile(await this.s3Service.get(rawKey, BucketType.RAW), originalPath);
      await this.transcoder.assertWithinSizeLimit(originalPath, rawKey, profile);
      await this.transcoder.assertDecodable(originalPath);
      await this.transcoder.convert(originalPath, convertedPath, profile);

      const key = this.images.buildProcessedKey(kind, ownerId, version);
      await this.s3Service.uploadStream(
        BucketType.PROCESSED,
        key,
        createReadStream(convertedPath),
        profile.contentType,
      );
      uploadedKey = key;

      await this.images.attachProcessed(kind, ownerId, key);

      await this.measure(kind, originalPath, convertedPath);

      await this.discard(rawKey, BucketType.RAW);
      stop({ outcome: "success" });
      return { key };
    } catch (error) {
      stop({ outcome: "failed" });

      if (this.isFinalAttempt(job)) {
        await this.discard(rawKey, BucketType.RAW);
        if (uploadedKey !== undefined) await this.discard(uploadedKey, BucketType.PROCESSED);
      }
      throw error;
    }
  }

  @Logged()
  private async measure(
    kind: TranscodeImageJob["kind"],
    originalPath: string,
    convertedPath: string,
  ): Promise<{ before: number; after: number }> {
    const [before, after] = await Promise.all([stat(originalPath), stat(convertedPath)]);
    if (before.size > 0) sizeRatio.observe({ kind }, after.size / before.size);
    return { before: before.size, after: after.size };
  }

  private isFinalAttempt(job: Job<TranscodeImageJob>): boolean {
    return job.attemptsMade >= (job.opts.attempts ?? 1);
  }

  @Logged()
  private async discard(key: string, bucket: BucketType): Promise<void> {
    try {
      await this.s3Service.deleteObject(key, bucket);
    } catch {
      // @Logged has already logged this failure
    }
  }
}
