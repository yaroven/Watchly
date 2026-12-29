import { NestFactory } from "@nestjs/core";
import { Logger } from "nestjs-pino";
import { EmailWorkerModule } from "./email-worker.module";

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(EmailWorkerModule, {
    bufferLogs: true,
  });
  app.enableShutdownHooks();
  app.useLogger(app.get(Logger));
}

void bootstrap();
