import { LogRootService } from "@common/logging/log-root.service";
import emailConfig from "@config/email.config";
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
import smtpConfig from "@config/smtp.config";
import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ScheduleModule } from "@nestjs/schedule";
import { EmailComposer } from "@services/email/email-composer.service";
import { EmailGateModule } from "@services/email/email-gate.module";
import { EmailModule } from "@services/email/email.module";
import { EmailRelaySchedule } from "@services/queues/email/email-relay-schedule.service";
import { EmailRelay } from "@services/queues/email/email-relay.service";
import { EmailProcessor } from "@services/queues/email/email.processor";
import { SmtpModule } from "@services/smtp/smtp.module";
import { UserTokenModule } from "@services/user-token/user-token.module";
import { LoggerModule } from "nestjs-pino";

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [redisConfig, loggerConfig, emailConfig, smtpConfig],
      isGlobal: true,
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        buildLoggerParams(configService.get<LoggerConfig>(LoggerConfigName)!, "email-worker"),
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redis = configService.get<RedisConfig>(RedisConfigName)!;
        return { connection: redisConnectionOptions(redis) };
      },
    }),
    ScheduleModule.forRoot(),
    EmailModule,
    EmailGateModule,
    SmtpModule,
    UserTokenModule,
  ],
  providers: [LogRootService, EmailComposer, EmailProcessor, EmailRelay, EmailRelaySchedule],
})
export class EmailWorkerModule {}
