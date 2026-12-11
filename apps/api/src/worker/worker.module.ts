import loggerConfig, {
  buildLoggerParams,
  LoggerConfig,
  LoggerConfigName,
} from "@config/logger.config";
import redisConfig, {
  RedisConfig,
  RedisConfigName,
  redisConnectionOptions,
} from "@config/redis.config";
import s3Config from "@config/s3.config";
import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ScheduleModule } from "@nestjs/schedule";
import { VideoRepository } from "@repositories/video.repository";
import { EngagementModule } from "@services/engagement/engagement.module";
import { FfmpegModule } from "@services/ffmpeg/ffmpeg.module";
import { ImageModule } from "@services/image/image.module";
import { LogRootService } from "@services/logging/log-root.service";
import { PrismaModule } from "@services/prisma/prisma.module";
import { IMAGE_TRANSCODE_QUEUE_OPTIONS } from "@services/queues/image-transcoder/image-transcode-queue.options";
import { ImageTranscoderProcessor } from "@services/queues/image-transcoder/image-transcoder.processor";
import { ImageTranscoderService } from "@services/queues/image-transcoder/image-transcoder.service";
import { ReactionDriftModule } from "@services/queues/reaction-recount/reaction-drift.module";
import { ReactionReconcileSchedule } from "@services/queues/reaction-recount/reaction-reconcile-schedule.service";
import { ReactionReconciler } from "@services/queues/reaction-recount/reaction-reconciler.service";
import { ReactionRecountModule } from "@services/queues/reaction-recount/reaction-recount.module";
import { ReactionRecountProcessor } from "@services/queues/reaction-recount/reaction-recount.processor";
import { S3CleanupProcessor } from "@services/queues/s3-cleanup/s3-cleanup-processor";
import { S3CleanupModule } from "@services/queues/s3-cleanup/s3-cleanup.module";
import { HlsTranscoder } from "@services/queues/video-transcoder/hls-transcoder.service";
import { VIDEO_TRANSCODE_QUEUE_OPTIONS } from "@services/queues/video-transcoder/video-transcode-queue.options";
import { VideoTranscodeScheduler } from "@services/queues/video-transcoder/video-transcode-scheduler.service";
import { VideoTranscoderProcessor } from "@services/queues/video-transcoder/video-transcoder-processor";
import { RedisModule } from "@services/redis/redis.module";
import { S3Module } from "@services/s3/s3.module";
import { VideoService } from "@services/video/video.service";
import { LoggerModule } from "nestjs-pino";

@Module({
  imports: [
    ConfigModule.forRoot({ load: [s3Config, redisConfig, loggerConfig], isGlobal: true }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        buildLoggerParams(configService.get<LoggerConfig>(LoggerConfigName)!, "transcoder-worker"),
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redis = configService.get<RedisConfig>(RedisConfigName)!;
        return { connection: redisConnectionOptions(redis) };
      },
    }),
    BullModule.registerQueue(VIDEO_TRANSCODE_QUEUE_OPTIONS, IMAGE_TRANSCODE_QUEUE_OPTIONS),
    S3Module,
    PrismaModule,
    ReactionRecountModule,
    S3CleanupModule,
    ReactionDriftModule,
    RedisModule,
    EngagementModule,
    FfmpegModule,
    ImageModule,

    ScheduleModule.forRoot(),
  ],
  providers: [
    LogRootService,
    ReactionRecountProcessor,
    ReactionReconciler,
    ReactionReconcileSchedule,

    HlsTranscoder,
    VideoTranscodeScheduler,
    VideoRepository,
    VideoService,
    VideoTranscoderProcessor,
    ImageTranscoderService,
    ImageTranscoderProcessor,
    S3CleanupProcessor,
  ],
})
export class WorkerModule {}
