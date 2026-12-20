import { AppModule } from "@app/app.module";
import { DEV_DEFAULTS } from "@config/dev-defaults.const";
import { requireInProduction } from "@config/env.util";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { SwaggerModule } from "@nestjs/swagger";
import { httpMetricsMiddleware } from "@services/metrics/http-metrics.middleware";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { Logger, LoggerErrorInterceptor } from "nestjs-pino";
import { collectDefaultMetrics } from "prom-client";
import { createApiDocument } from "./swagger";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.enableShutdownHooks();

  collectDefaultMetrics();
  app.use(httpMetricsMiddleware());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.use(cookieParser());

  app.useLogger(app.get(Logger));
  app.useGlobalInterceptors(new LoggerErrorInterceptor());

  app.use(helmet());

  const corsAllowedOrigins = requireInProduction(
    process.env.CORS_ALLOWED_ORIGINS,
    "CORS_ALLOWED_ORIGINS",
    DEV_DEFAULTS.CORS_ALLOWED_ORIGINS,
  );
  const allowedOrigins = corsAllowedOrigins.split(",").map((origin) => origin.trim());
  app.enableCors({ origin: allowedOrigins, credentials: true });

  SwaggerModule.setup("docs", app, createApiDocument(app));

  await app.listen(process.env.PORT ?? 3000, "0.0.0.0");
}

void bootstrap();
