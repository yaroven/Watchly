import { LogRootService } from "@common/logging/log-root.service";
import { BullModule, getQueueToken } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule, JwtModuleOptions } from "@nestjs/jwt";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { Queue } from "bullmq";
import { LoggerModule } from "nestjs-pino";
import { AppController } from "./app.controller";

import emailConfig from "@config/email.config";
import featureFlagConfig from "@config/feature-flag.config";
import jwtConfig, { JwtConfig, JwtConfigName } from "@config/jwt.config";
import loggerConfig, {
  buildLoggerParams,
  LoggerConfig,
  LoggerConfigName,
} from "@config/logger.config";
import omdbConfig from "@config/omdb.config";
import redisConfig, {
  queueProducerConnectionOptions,
  RedisConfig,
  RedisConfigName,
} from "@config/redis.config";
import s3Config from "@config/s3.config";
import { EmailGateModule } from "@services/email/email-gate.module";
import { EmailModule } from "@services/email/email.module";
import { CounterDriftMetricsService } from "@services/metrics/counter-drift-metrics.service";
import { EmailMetricsService } from "@services/metrics/email-metrics.service";
import { METRICS_QUEUES, QueueMetricsService } from "@services/metrics/queue-metrics.service";
import { PrismaModule } from "@services/prisma/prisma.module";
import { EMAIL_QUEUE_OPTIONS } from "@services/queues/email/email-queue.options";
import { IMAGE_TRANSCODE_QUEUE_OPTIONS } from "@services/queues/image-transcoder/image-transcode-queue.options";
import { ImageTranscoderModule } from "@services/queues/image-transcoder/image-transcoder.module";
import { ReactionDriftModule } from "@services/queues/reaction-recount/reaction-drift.module";
import { REACTION_RECOUNT_QUEUE_OPTIONS } from "@services/queues/reaction-recount/reaction-recount-queue.options";
import { ReactionRecountModule } from "@services/queues/reaction-recount/reaction-recount.module";
import { S3_CLEANUP_QUEUE_OPTIONS } from "@services/queues/s3-cleanup/s3-cleanup-queue.options";
import { S3CleanupModule } from "@services/queues/s3-cleanup/s3-cleanup.module";
import { VIDEO_TRANSCODE_QUEUE_OPTIONS } from "@services/queues/video-transcoder/video-transcode-queue.options";
import { VideoTranscoderModule } from "@services/queues/video-transcoder/video-transcoder.module";
import { RedisModule } from "@services/redis/redis.module";
import { S3Module } from "@services/s3/s3.module";
import { ArtistsModule } from "./endpoints/artists/artists.module";
import { AuthEndpointModule } from "./endpoints/auth/auth.module";
import { CommentsModule } from "./endpoints/comments/comments.module";
import { EmailsModule } from "./endpoints/emails/emails.module";
import { EpisodesModule } from "./endpoints/episodes/episodes.module";
import { ExternalRatingsEndpointModule } from "./endpoints/external-ratings/external-ratings.module";
import { FeatureFlagsModule } from "./endpoints/feature-flags/feature-flags.module";
import { GenresModule } from "./endpoints/genres/genres.module";
import { ImagesModule } from "./endpoints/images/images.module";
import { MetricsController } from "./endpoints/metrics/metrics.controller";
import { ReactionsModule } from "./endpoints/reactions/reactions.module";
import { SeasonsModule } from "./endpoints/seasons/seasons.module";
import { TitleCastEndpointModule } from "./endpoints/title-cast/title-cast.module";
import { TitlesModule } from "./endpoints/titles/titles.module";
import { UsersModule } from "./endpoints/users/users.module";
import { VideoTranscoderEndpointModule } from "./endpoints/video-transcoder/video-transcoder.module";
import { WatchlistsModule } from "./endpoints/watchlists/watchlists.module";

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 300,
        },
      ],
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const jwt = configService.get<JwtConfig>(JwtConfigName)!;
        return {
          secret: jwt.secret,
          signOptions: { expiresIn: jwt.expiresIn } as JwtModuleOptions["signOptions"],
        };
      },
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redis = configService.get<RedisConfig>(RedisConfigName)!;
        return { connection: queueProducerConnectionOptions(redis) };
      },
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        buildLoggerParams(configService.get<LoggerConfig>(LoggerConfigName)!, "api"),
    }),
    S3Module,
    ConfigModule.forRoot({
      load: [
        s3Config,
        redisConfig,
        loggerConfig,
        jwtConfig,
        omdbConfig,
        featureFlagConfig,
        emailConfig,
      ],
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    VideoTranscoderModule,
    ImageTranscoderModule,
    S3CleanupModule,
    TitlesModule,
    TitleCastEndpointModule,
    WatchlistsModule,
    PrismaModule,
    EpisodesModule,
    SeasonsModule,
    AuthEndpointModule,
    UsersModule,
    ArtistsModule,
    GenresModule,
    ExternalRatingsEndpointModule,
    CommentsModule,
    ImagesModule,
    VideoTranscoderEndpointModule,
    FeatureFlagsModule,
    ReactionsModule,
    ReactionRecountModule,
    ReactionDriftModule,
    RedisModule,
    EmailModule,
    EmailGateModule,
    EmailsModule,
  ],
  controllers: [AppController, MetricsController],
  providers: [
    LogRootService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },

    {
      provide: METRICS_QUEUES,
      inject: [
        getQueueToken(VIDEO_TRANSCODE_QUEUE_OPTIONS.name),
        getQueueToken(IMAGE_TRANSCODE_QUEUE_OPTIONS.name),
        getQueueToken(REACTION_RECOUNT_QUEUE_OPTIONS.name),
        getQueueToken(S3_CLEANUP_QUEUE_OPTIONS.name),
        getQueueToken(EMAIL_QUEUE_OPTIONS.name),
      ],
      useFactory: (...queues: Queue[]): Queue[] => queues,
    },
    QueueMetricsService,
    CounterDriftMetricsService,
    EmailMetricsService,
  ],
})
export class AppModule {}
